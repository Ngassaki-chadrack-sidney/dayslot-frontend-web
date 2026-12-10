import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";

import {
  ensureAccessToken,
  googleJson,
  type GoogleCalendar,
  type GoogleEvent,
} from "./google.ts";

type CalendarRow = {
  id: string;
  external_id: string;
  visible: boolean;
  write_back: boolean;
};

type TaskRow = {
  id: string;
  title: string;
  notes: string | null;
  scheduled_start: string | null;
  scheduled_duration_minutes: number | null;
  estimated_minutes: number | null;
  deleted_at: string | null;
};

type LinkRow = {
  task_id: string;
  calendar_id: string;
  external_event_id: string;
  etag: string | null;
  payload_hash: string | null;
};

const WINDOW_PAST_DAYS = 30;
const WINDOW_FUTURE_DAYS = 180;

function addDays(date: string, amount: number) {
  const [year, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + amount));
  return next.toISOString().slice(0, 10);
}

function responseStatus(event: GoogleEvent) {
  const self = event.attendees?.find((attendee) => attendee.self);
  return self?.responseStatus ?? null;
}

function toEventRow(userId: string, calendarId: string, event: GoogleEvent) {
  if (!event.id) {
    return null;
  }

  const allDay = Boolean(event.start?.date);
  let startsAt: string | null = null;
  let endsAt: string | null = null;

  if (allDay && event.start?.date) {
    startsAt = `${event.start.date}T00:00:00.000Z`;
    const endDate = event.end?.date ?? addDays(event.start.date, 1);
    endsAt = `${endDate}T00:00:00.000Z`;
  } else if (event.start?.dateTime) {
    startsAt = event.start.dateTime;
    endsAt =
      event.end?.dateTime ??
      new Date(new Date(startsAt).getTime() + 3_600_000).toISOString();
  }

  if (!startsAt || !endsAt) {
    return null;
  }

  return {
    user_id: userId,
    calendar_id: calendarId,
    external_id: event.id,
    title: event.summary ?? null,
    starts_at: startsAt,
    ends_at: endsAt,
    all_day: allDay,
    status: event.status ?? "confirmed",
    response_status: responseStatus(event),
    html_link: event.htmlLink ?? null,
    etag: event.etag ?? null,
    updated_at: event.updated ?? new Date().toISOString(),
  };
}

async function listCalendars(accessToken: string) {
  const items: GoogleCalendar[] = [];
  let pageToken: string | undefined;

  do {
    const url = new URL(
      "https://www.googleapis.com/calendar/v3/users/me/calendarList",
    );
    url.searchParams.set("maxResults", "250");
    if (pageToken) {
      url.searchParams.set("pageToken", pageToken);
    }
    const { response, data, text } = await googleJson<{
      items?: GoogleCalendar[];
      nextPageToken?: string;
    }>(url.toString(), accessToken);
    if (!response.ok) {
      throw new Error(
        `google_calendar_list_failed:${response.status}:${text.slice(0, 200)}`,
      );
    }
    items.push(...(data?.items ?? []));
    pageToken = data?.nextPageToken;
  } while (pageToken);

  return items;
}

type EventPage = {
  gone: boolean;
  items: GoogleEvent[];
  nextSyncToken: string | null;
};

async function fetchEventPages(
  accessToken: string,
  externalCalendarId: string,
  syncToken: string | null,
): Promise<EventPage> {
  const items: GoogleEvent[] = [];
  let nextSyncToken: string | null = null;
  let pageToken: string | undefined;

  do {
    const url = new URL(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
        externalCalendarId,
      )}/events`,
    );
    url.searchParams.set("maxResults", "2500");
    url.searchParams.set("showDeleted", "true");

    if (syncToken) {
      url.searchParams.set("syncToken", syncToken);
    } else {
      url.searchParams.set("singleEvents", "true");
      url.searchParams.set("orderBy", "startTime");
      url.searchParams.set(
        "timeMin",
        new Date(Date.now() - WINDOW_PAST_DAYS * 86_400_000).toISOString(),
      );
      url.searchParams.set(
        "timeMax",
        new Date(Date.now() + WINDOW_FUTURE_DAYS * 86_400_000).toISOString(),
      );
    }
    if (pageToken) {
      url.searchParams.set("pageToken", pageToken);
    }

    const { response, data, text } = await googleJson<{
      items?: GoogleEvent[];
      nextPageToken?: string;
      nextSyncToken?: string;
    }>(url.toString(), accessToken);

    if (response.status === 410) {
      return { gone: true, items: [], nextSyncToken: null };
    }
    if (!response.ok) {
      throw new Error(
        `google_events_failed:${response.status}:${text.slice(0, 200)}`,
      );
    }

    items.push(...(data?.items ?? []));
    pageToken = data?.nextPageToken;
    if (data?.nextSyncToken) {
      nextSyncToken = data.nextSyncToken;
    }
  } while (pageToken);

  return { gone: false, items, nextSyncToken };
}

async function syncCalendarEvents(
  admin: SupabaseClient,
  userId: string,
  calendarRow: CalendarRow,
  accessToken: string,
) {
  const { data: state } = await admin
    .from("calendar_sync_state")
    .select("sync_token")
    .eq("calendar_id", calendarRow.id)
    .maybeSingle();

  let page = await fetchEventPages(
    accessToken,
    calendarRow.external_id,
    state?.sync_token ?? null,
  );

  if (page.gone) {
    await admin
      .from("calendar_sync_state")
      .delete()
      .eq("calendar_id", calendarRow.id);
    page = await fetchEventPages(accessToken, calendarRow.external_id, null);
  }

  const cancelled: string[] = [];
  const rows: Record<string, unknown>[] = [];

  for (const event of page.items) {
    if (!event.id) {
      continue;
    }
    if (event.status === "cancelled") {
      cancelled.push(event.id);
      continue;
    }
    if (event.extendedProperties?.private?.dayslotTaskId) {
      continue;
    }
    const row = toEventRow(userId, calendarRow.id, event);
    if (row) {
      rows.push(row);
    }
  }

  for (let index = 0; index < cancelled.length; index += 100) {
    await admin
      .from("calendar_events")
      .delete()
      .eq("calendar_id", calendarRow.id)
      .in("external_id", cancelled.slice(index, index + 100));
  }

  for (let index = 0; index < rows.length; index += 100) {
    const { error } = await admin
      .from("calendar_events")
      .upsert(rows.slice(index, index + 100), {
        onConflict: "calendar_id,external_id",
      });
    if (error) {
      throw error;
    }
  }

  if (page.nextSyncToken) {
    const { error } = await admin
      .from("calendar_sync_state")
      .upsert(
        { calendar_id: calendarRow.id, sync_token: page.nextSyncToken },
        { onConflict: "calendar_id" },
      );
    if (error) {
      throw error;
    }
  }

  return rows.length;
}

async function hashPayload(value: unknown) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify(value)),
  );
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function createEvent(
  accessToken: string,
  externalCalendarId: string,
  body: Record<string, unknown>,
) {
  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
    externalCalendarId,
  )}/events`;
  const { response, data } = await googleJson<GoogleEvent>(url, accessToken, {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (!response.ok || !data?.id) {
    return null;
  }
  return data;
}

async function patchEvent(
  accessToken: string,
  externalCalendarId: string,
  eventId: string,
  body: Record<string, unknown>,
) {
  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
    externalCalendarId,
  )}/events/${encodeURIComponent(eventId)}`;
  const { response, data } = await googleJson<GoogleEvent>(url, accessToken, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  if (response.status === 404 || response.status === 410) {
    return { gone: true, event: null };
  }
  if (!response.ok || !data?.id) {
    return { gone: false, event: null };
  }
  return { gone: false, event: data };
}

async function syncTaskWrites(
  admin: SupabaseClient,
  userId: string,
  accessToken: string,
  calendarRows: CalendarRow[],
  calendarByExternalId: Map<string, GoogleCalendar>,
) {
  const target = calendarRows.find((calendar) => calendar.write_back) ?? null;
  const targetExternal = target
    ? calendarByExternalId.get(target.external_id)
    : undefined;
  const calendarById = new Map(
    calendarRows.map((calendar) => [calendar.id, calendar]),
  );

  const calendarIds = calendarRows.map((calendar) => calendar.id);
  const { data: linksData, error: linksError } = calendarIds.length
    ? await admin
        .from("task_calendar_links")
        .select("task_id,calendar_id,external_event_id,etag,payload_hash")
        .eq("user_id", userId)
        .in("calendar_id", calendarIds)
    : { data: [] as LinkRow[], error: null };
  if (linksError) {
    throw linksError;
  }

  const { data: tasksData, error: tasksError } = await admin
    .from("tasks")
    .select(
      "id,title,notes,scheduled_start,scheduled_duration_minutes,estimated_minutes,deleted_at",
    )
    .eq("user_id", userId);
  if (tasksError) {
    throw tasksError;
  }

  const links = (linksData ?? []) as LinkRow[];
  const tasks = (tasksData ?? []) as TaskRow[];
  const taskById = new Map(tasks.map((task) => [task.id, task]));
  const linkByTask = new Map(links.map((link) => [link.task_id, link]));
  const counters = {
    created: 0,
    updated: 0,
    deleted: 0,
    errors: [] as string[],
  };

  const deleteLink = async (link: LinkRow) => {
    const calendarRow = calendarById.get(link.calendar_id);
    const meta = calendarRow
      ? calendarByExternalId.get(calendarRow.external_id)
      : undefined;
    if (meta) {
      const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
        meta.id,
      )}/events/${encodeURIComponent(link.external_event_id)}`;
      const { response } = await googleJson(url, accessToken, {
        method: "DELETE",
      });
      if (!response.ok && response.status !== 404 && response.status !== 410) {
        counters.errors.push(`delete_failed:${response.status}`);
      }
    }
    await admin
      .from("task_calendar_links")
      .delete()
      .eq("task_id", link.task_id)
      .eq("user_id", userId);
    counters.deleted += 1;
  };

  for (const link of links) {
    const task = taskById.get(link.task_id);
    const shouldRemove =
      !target ||
      link.calendar_id !== target.id ||
      !task ||
      Boolean(task.deleted_at) ||
      !task.scheduled_start;
    if (shouldRemove) {
      try {
        await deleteLink(link);
      } catch (error) {
        counters.errors.push(
          error instanceof Error ? error.message : "delete_failed",
        );
      }
    }
  }

  if (!target || !targetExternal) {
    return counters;
  }

  for (const task of tasks) {
    if (task.deleted_at || !task.scheduled_start) {
      continue;
    }

    const start = new Date(task.scheduled_start);
    if (Number.isNaN(start.getTime())) {
      continue;
    }

    const duration =
      task.scheduled_duration_minutes ?? task.estimated_minutes ?? 30;
    const end = new Date(start.getTime() + duration * 60_000);
    const body = {
      summary: task.title,
      description: task.notes ?? undefined,
      start: { dateTime: start.toISOString() },
      end: { dateTime: end.toISOString() },
      extendedProperties: { private: { dayslotTaskId: task.id } },
    };
    const hash = await hashPayload({
      title: task.title,
      notes: task.notes ?? null,
      start: start.toISOString(),
      end: end.toISOString(),
      calendar: target.id,
    });

    const existing = linkByTask.get(task.id);

    if (existing && existing.calendar_id === target.id) {
      if (existing.payload_hash === hash) {
        continue;
      }
      const patched = await patchEvent(
        accessToken,
        targetExternal.id,
        existing.external_event_id,
        body,
      );
      if (patched.gone) {
        await deleteLink(existing);
      } else if (patched.event) {
        counters.updated += 1;
        await admin
          .from("task_calendar_links")
          .update({
            etag: patched.event.etag ?? existing.etag,
            payload_hash: hash,
            last_synced_at: new Date().toISOString(),
          })
          .eq("task_id", task.id)
          .eq("user_id", userId);
        continue;
      } else {
        counters.errors.push(`patch_failed:${task.id}`);
        continue;
      }
    }

    const created = await createEvent(accessToken, targetExternal.id, body);
    if (!created?.id) {
      counters.errors.push(`create_failed:${task.id}`);
      continue;
    }
    counters.created += 1;
    const { error } = await admin.from("task_calendar_links").upsert(
      {
        task_id: task.id,
        user_id: userId,
        calendar_id: target.id,
        external_event_id: created.id,
        etag: created.etag ?? null,
        payload_hash: hash,
        last_synced_at: new Date().toISOString(),
      },
      { onConflict: "task_id" },
    );
    if (error) {
      counters.errors.push(`link_failed:${task.id}`);
    }
  }

  return counters;
}

export async function syncAccount(
  admin: SupabaseClient,
  accountId: string,
  userId: string,
) {
  const tokens = await ensureAccessToken(admin, accountId);
  const accountCalendars = await listCalendars(tokens.access_token);

  const rows = accountCalendars
    .filter((calendar) => !calendar.deleted)
    .map((calendar) => ({
      user_id: userId,
      account_id: accountId,
      external_id: calendar.id,
      name: calendar.summaryOverride ?? calendar.summary ?? "Calendrier",
      color: calendar.backgroundColor ?? null,
    }));

  if (rows.length > 0) {
    const { error } = await admin
      .from("calendars")
      .upsert(rows, { onConflict: "account_id,external_id" });
    if (error) {
      throw error;
    }
  }

  const { data: calendarRows, error: calendarsError } = await admin
    .from("calendars")
    .select("id,external_id,visible,write_back")
    .eq("user_id", userId)
    .eq("account_id", accountId);
  if (calendarsError) {
    throw calendarsError;
  }

  const calendarByExternalId = new Map(
    accountCalendars
      .filter((calendar) => !calendar.deleted)
      .map((calendar) => [calendar.id, calendar]),
  );

  let eventCount = 0;
  const errors: string[] = [];

  for (const calendarRow of (calendarRows ?? []) as CalendarRow[]) {
    const meta = calendarByExternalId.get(calendarRow.external_id);
    if (!meta) {
      continue;
    }
    try {
      eventCount += await syncCalendarEvents(
        admin,
        userId,
        calendarRow,
        tokens.access_token,
      );
    } catch (error) {
      errors.push(
        `${calendarRow.external_id}:${
          error instanceof Error ? error.message : "sync_failed"
        }`,
      );
    }
  }

  const writes = await syncTaskWrites(
    admin,
    userId,
    tokens.access_token,
    (calendarRows ?? []) as CalendarRow[],
    calendarByExternalId,
  );

  await admin
    .from("calendar_accounts")
    .update({ last_synced_at: new Date().toISOString(), status: "active" })
    .eq("id", accountId)
    .eq("user_id", userId);

  return {
    calendars: (calendarRows ?? []).length,
    events: eventCount,
    writes,
    errors,
  };
}
