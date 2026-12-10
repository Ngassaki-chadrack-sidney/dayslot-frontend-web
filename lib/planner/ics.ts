export type IcsEvent = {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  allDay: boolean;
};

type ParsedDate = {
  date: Date;
  allDay: boolean;
};

type Recurrence = {
  freq: string;
  interval: number;
  count?: number;
  until?: Date;
  byDay: string[];
};

type RawEvent = {
  uid?: string;
  summary?: string;
  start?: ParsedDate;
  end?: ParsedDate;
  durationMs?: number;
  rrule?: string;
  exdates: Date[];
  status?: string;
};

const DAY_INDEX: Record<string, number> = {
  SU: 0,
  MO: 1,
  TU: 2,
  WE: 3,
  TH: 4,
  FR: 5,
  SA: 6,
};

function unescapeText(value: string) {
  return value
    .replace(/\\n/gi, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\");
}

function parseProperty(line: string) {
  const colon = line.indexOf(":");
  if (colon === -1) {
    return null;
  }

  const head = line.slice(0, colon);
  const value = line.slice(colon + 1);
  const segments = head.split(";");
  const name = segments.shift()?.toUpperCase();
  if (!name) {
    return null;
  }

  const params: Record<string, string> = {};
  for (const segment of segments) {
    const equals = segment.indexOf("=");
    if (equals === -1) {
      params[segment.toUpperCase()] = "";
    } else {
      params[segment.slice(0, equals).toUpperCase()] = segment
        .slice(equals + 1)
        .replace(/^"|"$/g, "");
    }
  }

  return { name, params, value };
}

function timeZoneOffsetMs(date: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = formatter.formatToParts(date);
  const values: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      values[part.type] = Number(part.value);
    }
  }
  const asUtc = Date.UTC(
    values.year,
    values.month - 1,
    values.day,
    values.hour,
    values.minute,
    values.second,
  );
  return asUtc - date.getTime();
}

function wallTimeInZoneToUtc(
  year: number,
  month: number,
  day: number,
  hours: number,
  minutes: number,
  seconds: number,
  timeZone: string,
) {
  const wall = Date.UTC(year, month, day, hours, minutes, seconds);
  try {
    let instant = wall;
    for (let index = 0; index < 2; index += 1) {
      instant = wall - timeZoneOffsetMs(new Date(instant), timeZone);
    }
    return new Date(instant);
  } catch {
    return null;
  }
}

function toLocalIso(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
    date.getSeconds(),
  )}`;
}

function parseIcsDate(
  value: string,
  params: Record<string, string>,
): ParsedDate | null {
  const trimmed = value.trim();
  const isDateValue = params.VALUE === "DATE" || /^\d{8}$/.test(trimmed);

  if (isDateValue) {
    const year = Number(trimmed.slice(0, 4));
    const month = Number(trimmed.slice(4, 6));
    const day = Number(trimmed.slice(6, 8));
    if (!year || !month || !day) return null;
    return { date: new Date(year, month - 1, day, 0, 0, 0), allDay: true };
  }

  const match = trimmed.match(
    /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/,
  );
  if (!match) {
    return null;
  }

  const [, y, mo, d, h, mi, s, z] = match;
  const year = Number(y);
  const month = Number(mo);
  const day = Number(d);
  const hours = Number(h);
  const minutes = Number(mi);
  const seconds = Number(s);

  if (z) {
    return {
      date: new Date(Date.UTC(year, month - 1, day, hours, minutes, seconds)),
      allDay: false,
    };
  }

  const timeZone = params.TZID;
  if (timeZone) {
    const zoned = wallTimeInZoneToUtc(
      year,
      month - 1,
      day,
      hours,
      minutes,
      seconds,
      timeZone,
    );
    if (zoned) {
      return { date: zoned, allDay: false };
    }
  }

  return {
    date: new Date(year, month - 1, day, hours, minutes, seconds),
    allDay: false,
  };
}

function parseDuration(value: string) {
  const match = value
    .trim()
    .match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
  if (!match) return undefined;
  const days = Number(match[1] ?? 0);
  const hours = Number(match[2] ?? 0);
  const minutes = Number(match[3] ?? 0);
  const seconds = Number(match[4] ?? 0);
  const total =
    days * 86_400_000 + hours * 3_600_000 + minutes * 60_000 + seconds * 1_000;
  return total > 0 ? total : undefined;
}

function parseRecurrence(value: string): Recurrence {
  const parts = value.split(";");
  const map: Record<string, string> = {};
  for (const part of parts) {
    const [key, val] = part.split("=");
    if (key && val) {
      map[key.toUpperCase()] = val;
    }
  }

  const untilRaw = map.UNTIL;
  let until: Date | undefined;
  if (untilRaw) {
    const parsed = parseIcsDate(untilRaw, {});
    until = parsed?.date;
  }

  return {
    freq: (map.FREQ ?? "DAILY").toUpperCase(),
    interval: Math.max(1, Number(map.INTERVAL ?? 1) || 1),
    count: map.COUNT ? Number(map.COUNT) : undefined,
    until,
    byDay: map.BYDAY
      ? map.BYDAY.split(",").map((day) => day.trim().toUpperCase())
      : [],
  };
}

function addDays(date: Date, amount: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function addMonths(date: Date, amount: number) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + amount);
  return next;
}

function occurrenceDates(
  start: Date,
  rule: Recurrence,
  rangeStart: Date,
  rangeEnd: Date,
): Date[] {
  const results: Date[] = [];
  const hardLimit = 1000;
  let generated = 0;

  const withinRange = (date: Date) =>
    date.getTime() <= rangeEnd.getTime() &&
    date.getTime() >= rangeStart.getTime() - 86_400_000;

  const shouldStop = (date: Date) => {
    if (rule.count !== undefined && generated >= rule.count) return true;
    if (rule.until && date.getTime() > rule.until.getTime()) return true;
    return date.getTime() > rangeEnd.getTime() || generated > hardLimit;
  };

  if (rule.freq === "DAILY") {
    let cursor = new Date(start);
    while (!shouldStop(cursor)) {
      generated += 1;
      if (withinRange(cursor)) results.push(new Date(cursor));
      cursor = addDays(cursor, rule.interval);
    }
    return results;
  }

  if (rule.freq === "WEEKLY") {
    const weekdays =
      rule.byDay.length > 0
        ? rule.byDay
            .map((day) => DAY_INDEX[day.slice(-2)])
            .filter((index): index is number => index !== undefined)
        : [start.getDay()];

    const weekStart = new Date(start);
    weekStart.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    weekStart.setHours(
      start.getHours(),
      start.getMinutes(),
      start.getSeconds(),
      0,
    );

    let week = new Date(weekStart);
    let guard = 0;
    while (!shouldStop(week) && guard < hardLimit) {
      guard += 1;
      for (const weekday of weekdays) {
        const occurrence = addDays(week, (weekday + 6) % 7);
        occurrence.setHours(
          start.getHours(),
          start.getMinutes(),
          start.getSeconds(),
          0,
        );
        if (occurrence.getTime() < start.getTime()) continue;
        if (shouldStop(occurrence)) break;
        generated += 1;
        if (withinRange(occurrence)) results.push(occurrence);
      }
      week = addDays(week, 7 * rule.interval);
    }
    return results;
  }

  if (rule.freq === "MONTHLY") {
    let cursor = new Date(start);
    while (!shouldStop(cursor)) {
      generated += 1;
      if (withinRange(cursor)) results.push(new Date(cursor));
      cursor = addMonths(cursor, rule.interval);
    }
    return results;
  }

  if (rule.freq === "YEARLY") {
    let cursor = new Date(start);
    while (!shouldStop(cursor)) {
      generated += 1;
      if (withinRange(cursor)) results.push(new Date(cursor));
      const next = new Date(cursor);
      next.setFullYear(next.getFullYear() + rule.interval);
      cursor = next;
    }
    return results;
  }

  if (withinRange(start)) results.push(new Date(start));
  return results;
}

function expandEvent(
  raw: RawEvent,
  rangeStart: Date,
  rangeEnd: Date,
): IcsEvent[] {
  if (!raw.start) {
    return [];
  }

  const start = raw.start.date;
  const end =
    raw.end?.date ??
    (raw.durationMs
      ? new Date(start.getTime() + raw.durationMs)
      : new Date(
          start.getTime() + (raw.start.allDay ? 86_400_000 : 3_600_000),
        ));
  const durationMs = Math.max(0, end.getTime() - start.getTime());
  const baseId = raw.uid ?? `${start.getTime()}-${raw.summary ?? "event"}`;
  const title = unescapeText(raw.summary ?? "").trim() || "Sans titre";

  const dates = raw.rrule
    ? occurrenceDates(start, parseRecurrence(raw.rrule), rangeStart, rangeEnd)
    : [start];

  const exdates = new Set(raw.exdates.map((date) => date.getTime()));

  return dates
    .filter((date) => !exdates.has(date.getTime()))
    .filter(
      (date) =>
        date.getTime() + durationMs >= rangeStart.getTime() &&
        date.getTime() <= rangeEnd.getTime(),
    )
    .flatMap((date): IcsEvent[] => {
      const allDay = raw.start?.allDay ?? false;

      if (allDay) {
        const dayCount = Math.max(1, Math.round(durationMs / 86_400_000));
        return Array.from({ length: dayCount }, (_, offset) => {
          const day = addDays(date, offset);
          return {
            id: `${baseId}@${day.getTime()}`,
            title,
            startsAt: toLocalIso(day),
            endsAt: toLocalIso(addDays(day, 1)),
            allDay: true,
          };
        });
      }

      const occEnd = new Date(date.getTime() + durationMs);
      return [
        {
          id: `${baseId}@${date.getTime()}`,
          title,
          startsAt: date.toISOString(),
          endsAt: occEnd.toISOString(),
          allDay: false,
        },
      ];
    });
}

export function parseIcs(
  text: string,
  rangeStart: Date,
  rangeEnd: Date,
): IcsEvent[] {
  const unfolded = text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "");
  const lines = unfolded.split("\n");

  const events: IcsEvent[] = [];
  let current: RawEvent | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === "BEGIN:VEVENT") {
      current = { exdates: [] };
      continue;
    }
    if (trimmed === "END:VEVENT") {
      if (current && current.status !== "CANCELLED") {
        events.push(...expandEvent(current, rangeStart, rangeEnd));
      }
      current = null;
      continue;
    }
    if (!current) {
      continue;
    }

    const property = parseProperty(line);
    if (!property) {
      continue;
    }

    switch (property.name) {
      case "UID":
        current.uid = property.value.trim();
        break;
      case "SUMMARY":
        current.summary = property.value;
        break;
      case "DTSTART": {
        const parsed = parseIcsDate(property.value, property.params);
        if (parsed) current.start = parsed;
        break;
      }
      case "DTEND": {
        const parsed = parseIcsDate(property.value, property.params);
        if (parsed) current.end = parsed;
        break;
      }
      case "DURATION":
        current.durationMs = parseDuration(property.value);
        break;
      case "RRULE":
        current.rrule = property.value;
        break;
      case "EXDATE": {
        for (const value of property.value.split(",")) {
          const parsed = parseIcsDate(value, property.params);
          if (parsed) current.exdates.push(parsed.date);
        }
        break;
      }
      case "STATUS":
        current.status = property.value.trim().toUpperCase();
        break;
    }
  }

  return events;
}
