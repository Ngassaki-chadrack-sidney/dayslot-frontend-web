import { generateKeyBetween } from "fractional-indexing";
import type { SupabaseClient } from "@supabase/supabase-js";
import { toast } from "sonner";

import type { Database } from "@/lib/supabase/database.types";
import {
  isoToTime,
  listTones,
  toDateKey,
} from "@/components/planner/planner-data";

import type {
  CalendarAccountRow,
  CalendarEvent,
  CalendarEventRow,
  CalendarRow,
  Label,
  LabelRow,
  ListRow,
  ListUpdate,
  PlannerData,
  Priority,
  ProfileRow,
  Task,
  TaskList,
  TaskRow,
  TaskUpdate,
  Tone,
  UserSettingsRow,
} from "./types";

type Client = SupabaseClient<Database>;

const tones: Tone[] = listTones;

export function toneFromColor(color: string | null | undefined): Tone {
  if (color && tones.includes(color as Tone)) {
    return color as Tone;
  }
  return "gray";
}

export function priorityFromNumber(value: number): Priority | undefined {
  if (value >= 3) return "high";
  if (value === 2) return "medium";
  if (value === 1) return "low";
  return undefined;
}

export function priorityToNumber(value: Priority | undefined): number {
  if (value === "high") return 3;
  if (value === "medium") return 2;
  if (value === "low") return 1;
  return 0;
}

export function mapLabel(row: LabelRow): Label {
  return { name: row.name, tone: toneFromColor(row.color) };
}

export function mapTask(row: TaskRow, labels: Map<string, LabelRow>): Task {
  const labelRow = row.label_id ? labels.get(row.label_id) : undefined;

  return {
    id: row.id,
    title: row.title,
    notes: row.notes ?? undefined,
    listId: row.list_id ?? undefined,
    labelId: row.label_id ?? undefined,
    label: labelRow ? mapLabel(labelRow) : undefined,
    estimatedMinutes: row.estimated_minutes ?? undefined,
    actualSeconds: row.actual_seconds,
    completed: row.completed_at !== null,
    scheduledDate: row.scheduled_date ?? undefined,
    scheduledStart: row.scheduled_start
      ? isoToTime(row.scheduled_start)
      : undefined,
    durationMinutes: row.scheduled_duration_minutes ?? undefined,
    originListId: row.origin_list_id ?? undefined,
    priority: priorityFromNumber(row.priority),
    dueAt: row.due_at ?? undefined,
    position: row.position,
    version: row.version,
  };
}

export function mapLists(rows: ListRow[]): TaskList[] {
  let colorIndex = 0;

  return rows.map((row) => {
    const tone = row.is_brain_dump
      ? "teal"
      : tones[colorIndex++ % tones.length];
    return {
      id: row.id,
      name: row.name,
      emoji: row.emoji ?? undefined,
      tone,
      isBrainDump: row.is_brain_dump,
      collapsed: row.collapsed,
    };
  });
}

export function nextPosition(items: { position: string }[]): string {
  const last = [...items]
    .sort((a, b) => a.position.localeCompare(b.position))
    .at(-1);
  return generateKeyBetween(last?.position ?? null, null);
}

async function fetchProfile(
  client: Client,
  userId: string,
): Promise<ProfileRow> {
  const { data, error } = await client
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (data) {
    return data;
  }

  const { data: created, error: createError } = await client
    .from("profiles")
    .insert({ id: userId })
    .select("*")
    .single();

  if (createError) {
    throw createError;
  }

  return created;
}

async function fetchSettings(
  client: Client,
  userId: string,
): Promise<UserSettingsRow> {
  const { data, error } = await client
    .from("user_settings")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (data) {
    return data;
  }

  const { data: created, error: createError } = await client
    .from("user_settings")
    .insert({ user_id: userId })
    .select("*")
    .single();

  if (createError) {
    throw createError;
  }

  return created;
}

export async function fetchPlannerData(
  client: Client,
  userId: string,
  today?: string,
): Promise<PlannerData> {
  const [listsResult, labelsResult, tasksResult, settings, profile] =
    await Promise.all([
      client.from("lists").select("*").is("deleted_at", null).order("position"),
      client.from("labels").select("*").is("deleted_at", null).order("name"),
      client.from("tasks").select("*").is("deleted_at", null).order("position"),
      fetchSettings(client, userId),
      fetchProfile(client, userId),
    ]);

  if (listsResult.error) throw listsResult.error;
  if (labelsResult.error) throw labelsResult.error;
  if (tasksResult.error) throw tasksResult.error;

  let taskRows = tasksResult.data;

  if (today && settings.rollover_enabled) {
    const moved = await runRollover(client, userId, today, settings);
    if (moved > 0) {
      const { data: refreshed } = await client
        .from("tasks")
        .select("*")
        .is("deleted_at", null)
        .order("position");
      if (refreshed) {
        taskRows = refreshed;
      }
    }
  }

  const labelMap = new Map(labelsResult.data.map((row) => [row.id, row]));

  return {
    lists: listsResult.data,
    labels: labelsResult.data,
    tasks: taskRows.map((row) => mapTask(row, labelMap)),
    settings,
    profile,
  };
}

const rolloverChecked = new Set<string>();

/**
 * Rolls unfinished tasks scheduled before today onto today, preserving their
 * order, and places them at the top or bottom of the day based on settings.
 * Runs at most once per user/day per session; the operation is idempotent.
 */
async function runRollover(
  client: Client,
  userId: string,
  today: string,
  settings: UserSettingsRow,
): Promise<number> {
  const key = `${userId}:${today}`;
  if (rolloverChecked.has(key)) return 0;
  rolloverChecked.add(key);

  const { data: overdue, error } = await client
    .from("tasks")
    .select("id, position")
    .is("deleted_at", null)
    .is("completed_at", null)
    .lt("scheduled_date", today)
    .order("position");

  if (error || !overdue || overdue.length === 0) return 0;

  const { data: dayRows, error: dayError } = await client
    .from("tasks")
    .select("position")
    .is("deleted_at", null)
    .eq("scheduled_date", today)
    .order("position");

  if (dayError) return 0;

  const dayPositions = (dayRows ?? [])
    .map((row) => row.position)
    .sort((a, b) => a.localeCompare(b));

  const useTop = settings.rollover_position !== "bottom";
  const assignments: { id: string; position: string }[] = [];

  if (useTop) {
    let boundary: string | null = dayPositions[0] ?? null;
    const keys: string[] = [];
    for (let index = overdue.length - 1; index >= 0; index -= 1) {
      const key = generateKeyBetween(null, boundary);
      keys.unshift(key);
      boundary = key;
    }
    overdue.forEach((row, index) => {
      assignments.push({ id: row.id, position: keys[index] });
    });
  } else {
    let boundary: string | null = dayPositions.at(-1) ?? null;
    overdue.forEach((row) => {
      const key = generateKeyBetween(boundary, null);
      assignments.push({ id: row.id, position: key });
      boundary = key;
    });
  }

  const results = await Promise.all(
    assignments.map(({ id, position }) =>
      client
        .from("tasks")
        .update({
          scheduled_date: today,
          scheduled_start: null,
          scheduled_duration_minutes: null,
          position,
        })
        .eq("id", id),
    ),
  );

  const moved = results.filter((result) => !result.error).length;
  if (moved === 0) return 0;

  try {
    await client
      .from("profiles")
      .update({ last_rollover_date: today })
      .eq("id", userId);
  } catch {
    // Best effort: rollover already applied to tasks.
  }

  toast.info("Rollover automatique", {
    description:
      moved === 1
        ? "1 tâche non terminée a été reportée à aujourd'hui."
        : `${moved} tâches non terminées ont été reportées à aujourd'hui.`,
  });

  return moved;
}

export type CreateTaskInput = {
  title: string;
  position: string;
  listId?: string | null;
  scheduledDate?: string | null;
  scheduledStart?: string | null;
  scheduledDurationMinutes?: number | null;
  estimatedMinutes?: number | null;
  labelId?: string | null;
  priority?: number;
  notes?: string | null;
};

export async function createTask(
  client: Client,
  userId: string,
  input: CreateTaskInput,
): Promise<TaskRow> {
  const { data, error } = await client
    .from("tasks")
    .insert({
      user_id: userId,
      title: input.title,
      position: input.position,
      list_id: input.listId ?? null,
      scheduled_date: input.scheduledDate ?? null,
      scheduled_start: input.scheduledStart ?? null,
      scheduled_duration_minutes: input.scheduledDurationMinutes ?? null,
      estimated_minutes: input.estimatedMinutes ?? null,
      label_id: input.labelId ?? null,
      priority: input.priority ?? 0,
      notes: input.notes ?? null,
    })
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function updateTask(
  client: Client,
  id: string,
  patch: TaskUpdate,
): Promise<TaskRow> {
  const { data, error } = await client
    .from("tasks")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function softDeleteTask(client: Client, id: string) {
  const { error } = await client
    .from("tasks")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    throw error;
  }
}

export async function setTaskCompleted(
  client: Client,
  id: string,
  completed: boolean,
) {
  if (completed) {
    const { error } = await client.rpc("complete_task", { p_task_id: id });
    if (error) throw error;
    return;
  }

  const { error } = await client
    .from("tasks")
    .update({ completed_at: null })
    .eq("id", id);

  if (error) {
    throw error;
  }
}

export type MoveTarget =
  | { kind: "day"; date: string; position: string }
  | { kind: "list"; listId: string; position: string }
  | {
      kind: "timebox";
      date: string;
      start: string;
      durationMinutes: number;
    };

export async function moveTask(
  client: Client,
  task: Pick<Task, "id" | "listId" | "originListId">,
  target: MoveTarget,
) {
  const originListId = task.listId ?? task.originListId ?? null;

  const patch: TaskUpdate =
    target.kind === "day"
      ? {
          list_id: null,
          origin_list_id: originListId,
          scheduled_date: target.date,
          scheduled_start: null,
          scheduled_duration_minutes: null,
          position: target.position,
        }
      : target.kind === "list"
        ? {
            list_id: target.listId,
            origin_list_id: null,
            scheduled_date: null,
            scheduled_start: null,
            scheduled_duration_minutes: null,
            position: target.position,
          }
        : {
            list_id: null,
            origin_list_id: originListId,
            scheduled_date: target.date,
            scheduled_start: target.start,
            scheduled_duration_minutes: target.durationMinutes,
          };

  const { error } = await client.from("tasks").update(patch).eq("id", task.id);

  if (error) {
    throw error;
  }
}

export async function unscheduleTask(client: Client, id: string) {
  const { error } = await client
    .from("tasks")
    .update({
      list_id: null,
      scheduled_date: null,
      scheduled_start: null,
      scheduled_duration_minutes: null,
    })
    .eq("id", id);

  if (error) {
    throw error;
  }
}

export async function updateSettings(
  client: Client,
  userId: string,
  patch: Database["public"]["Tables"]["user_settings"]["Update"],
) {
  const { error } = await client
    .from("user_settings")
    .update(patch)
    .eq("user_id", userId);

  if (error) {
    throw error;
  }
}

export async function updateProfile(
  client: Client,
  userId: string,
  patch: Database["public"]["Tables"]["profiles"]["Update"],
) {
  const { error } = await client
    .from("profiles")
    .update(patch)
    .eq("id", userId);

  if (error) {
    throw error;
  }
}

export async function createList(
  client: Client,
  userId: string,
  input: { name: string; position: string },
): Promise<ListRow> {
  const { data, error } = await client
    .from("lists")
    .insert({ user_id: userId, name: input.name, position: input.position })
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function updateList(
  client: Client,
  id: string,
  patch: ListUpdate,
): Promise<ListRow> {
  const { data, error } = await client
    .from("lists")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function softDeleteList(client: Client, id: string) {
  const { error } = await client
    .from("lists")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    throw error;
  }
}

/**
 * Réassigne les tâches d'une liste avant sa suppression douce : les tâches
 * encore dans la liste rejoignent `targetListId`, et celles qui en viennent
 * (planifiées, `list_id` à null) gardent ce dossier comme origine.
 */
export async function reassignListTasks(
  client: Client,
  listId: string,
  targetListId: string,
) {
  const [inList, fromList] = await Promise.all([
    client
      .from("tasks")
      .update({ list_id: targetListId })
      .eq("list_id", listId),
    client
      .from("tasks")
      .update({ origin_list_id: targetListId })
      .eq("origin_list_id", listId),
  ]);

  if (inList.error) throw inList.error;
  if (fromList.error) throw fromList.error;
}

export type CalendarSources = {
  accounts: CalendarAccountRow[];
  calendars: CalendarRow[];
  events: CalendarEvent[];
};

function mapCalendarEvent(
  row: CalendarEventRow,
  calendars: Map<string, CalendarRow>,
): CalendarEvent {
  const calendar = calendars.get(row.calendar_id);

  return {
    id: row.id,
    title: row.title || "Sans titre",
    date: row.all_day
      ? row.starts_at.slice(0, 10)
      : toDateKey(new Date(row.starts_at)),
    start: isoToTime(row.starts_at),
    end: isoToTime(row.ends_at),
    calendar: calendar?.name ?? "Calendrier",
    color: calendar?.color ?? undefined,
    source: "server",
    allDay: row.all_day,
    readOnly: true,
  };
}

export async function fetchCalendarSources(
  client: Client,
  userId: string,
  rangeStartIso: string,
  rangeEndIso: string,
): Promise<CalendarSources> {
  // Les erreurs remontent à React Query : une table absente ou un droit
  // manquant ne doit pas ressembler à « aucun calendrier ».
  const [accountsResult, calendarsResult] = await Promise.all([
    client.from("calendar_accounts").select("*").eq("user_id", userId),
    client.from("calendars").select("*").eq("user_id", userId),
  ]);

  if (accountsResult.error) throw accountsResult.error;
  if (calendarsResult.error) throw calendarsResult.error;

  const calendars = calendarsResult.data;
  const visibleIds = calendars
    .filter((calendar) => calendar.visible)
    .map((calendar) => calendar.id);

  if (visibleIds.length === 0) {
    return {
      accounts: accountsResult.data,
      calendars,
      events: [],
    };
  }

  const { data: eventRows, error: eventsError } = await client
    .from("calendar_events")
    .select("*")
    .in("calendar_id", visibleIds)
    .lt("starts_at", rangeEndIso)
    .gt("ends_at", rangeStartIso)
    .neq("status", "cancelled")
    .order("starts_at");

  if (eventsError) throw eventsError;

  const calendarMap = new Map(
    calendars.map((calendar) => [calendar.id, calendar]),
  );

  return {
    accounts: accountsResult.data,
    calendars,
    events: eventRows.map((row) => mapCalendarEvent(row, calendarMap)),
  };
}

export async function setCalendarVisibility(
  client: Client,
  id: string,
  visible: boolean,
) {
  const { error } = await client
    .from("calendars")
    .update({ visible })
    .eq("id", id);

  if (error) {
    throw error;
  }
}

export async function setCalendarWriteBack(
  client: Client,
  id: string,
  writeBack: boolean,
) {
  const { error } = await client
    .from("calendars")
    .update({ write_back: writeBack })
    .eq("id", id);

  if (error) {
    throw error;
  }
}

/**
 * Désigne le calendrier dans lequel les tâches planifiées sont écrites.
 * Un seul calendrier par compte peut être la cible : la synchro serveur
 * prend la première cible trouvée.
 */
export async function setCalendarWriteTarget(
  client: Client,
  accountId: string,
  calendarId: string | null,
) {
  const { error: clearError } = await client
    .from("calendars")
    .update({ write_back: false })
    .eq("account_id", accountId)
    .eq("write_back", true);

  if (clearError) {
    throw clearError;
  }

  if (!calendarId) {
    return;
  }

  const { error } = await client
    .from("calendars")
    .update({ write_back: true })
    .eq("id", calendarId)
    .eq("account_id", accountId);

  if (error) {
    throw error;
  }
}
