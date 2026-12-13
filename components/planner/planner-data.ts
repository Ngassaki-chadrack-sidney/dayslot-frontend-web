import type { Priority, Task, TaskList, Tone } from "./planner-types";

export const DAY_COUNT = 7;
/** Plage de travail : placement automatique et position de départ de la Timebox. */
export const TIMEBOX_START = 8;
export const TIMEBOX_END = 20;
export const PIXELS_PER_HOUR = 72;
export const DAILY_CAPACITY_MINUTES = 360;

export type TimeFormat = "24h" | "12h";

export const toneStyles: Record<
  Tone,
  {
    dot: string;
    text: string;
    soft: string;
    border: string;
    block: string;
    blockMeta: string;
  }
> = {
  teal: {
    dot: "bg-emerald-500",
    text: "text-emerald-700 dark:text-emerald-300",
    soft: "bg-emerald-500/10",
    border: "border-emerald-500/25",
    block: "border-emerald-600/30 bg-emerald-600 text-white",
    blockMeta: "text-white/80",
  },
  blue: {
    dot: "bg-sky-500",
    text: "text-sky-700 dark:text-sky-300",
    soft: "bg-sky-500/10",
    border: "border-sky-500/25",
    block:
      "border-sky-200 bg-sky-100 text-sky-950 dark:border-sky-500/30 dark:bg-sky-500/20 dark:text-sky-100",
    blockMeta: "text-sky-800/80 dark:text-sky-100/70",
  },
  purple: {
    dot: "bg-violet-500",
    text: "text-violet-700 dark:text-violet-300",
    soft: "bg-violet-500/10",
    border: "border-violet-500/25",
    block: "border-indigo-600/30 bg-indigo-500 text-white",
    blockMeta: "text-white/80",
  },
  amber: {
    dot: "bg-amber-500",
    text: "text-amber-700 dark:text-amber-300",
    soft: "bg-amber-500/10",
    border: "border-amber-500/25",
    block: "border-amber-600/30 bg-amber-500 text-white",
    blockMeta: "text-white/80",
  },
  lime: {
    dot: "bg-lime-500",
    text: "text-lime-700 dark:text-lime-300",
    soft: "bg-lime-500/10",
    border: "border-lime-500/25",
    block: "border-lime-600/30 bg-lime-400 text-lime-950",
    blockMeta: "text-lime-900/70",
  },
  pink: {
    dot: "bg-pink-500",
    text: "text-pink-700 dark:text-pink-300",
    soft: "bg-pink-500/10",
    border: "border-pink-500/25",
    block: "border-pink-600/30 bg-pink-500 text-white",
    blockMeta: "text-white/80",
  },
  orange: {
    dot: "bg-orange-500",
    text: "text-orange-700 dark:text-orange-300",
    soft: "bg-orange-500/10",
    border: "border-orange-500/25",
    block: "border-orange-600/30 bg-orange-500 text-white",
    blockMeta: "text-white/80",
  },
  gray: {
    dot: "bg-slate-400",
    text: "text-slate-600 dark:text-slate-300",
    soft: "bg-slate-500/10",
    border: "border-slate-500/25",
    block:
      "border-slate-300 bg-slate-200 text-slate-800 dark:border-slate-500/30 dark:bg-slate-600/40 dark:text-slate-100",
    blockMeta: "text-slate-600/80 dark:text-slate-300/70",
  },
};

export const priorityStyles: Record<
  Priority,
  { label: string; className: string }
> = {
  high: { label: "Priorité haute", className: "text-rose-500" },
  medium: { label: "Priorité moyenne", className: "text-amber-500" },
  low: { label: "Priorité basse", className: "text-sky-500" },
};

export const listTones: Tone[] = [
  "teal",
  "amber",
  "purple",
  "lime",
  "blue",
  "pink",
  "orange",
];

const weekdaysShort = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
});
const weekdaysLong = new Intl.DateTimeFormat("fr-FR", { weekday: "long" });
const monthsShort = new Intl.DateTimeFormat("fr-FR", { month: "short" });
const monthsLong = new Intl.DateTimeFormat("fr-FR", { month: "long" });

/** Dossier d'une tâche : liste courante ou, une fois planifiée, liste d'origine. */
export function folderForTask(
  task: Task,
  lists: TaskList[],
): TaskList | undefined {
  const id = task.listId ?? task.originListId;
  return id ? lists.find((list) => list.id === id) : undefined;
}

export function parseDateKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDaysToKey(key: string, amount: number) {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + amount);
  return toDateKey(date);
}

export function daysFrom(start: string, count: number) {
  return Array.from({ length: count }, (_, index) =>
    addDaysToKey(start, index),
  );
}

export function weekdayShort(key: string) {
  return weekdaysShort.format(parseDateKey(key)).replace(".", "");
}

export function weekdayLong(key: string) {
  return weekdaysLong.format(parseDateKey(key));
}

export function dayNumber(key: string) {
  return parseDateKey(key).getDate();
}

export function monthShort(key: string) {
  return monthsShort.format(parseDateKey(key)).replace(".", "");
}

export function monthLong(key: string) {
  return monthsLong.format(parseDateKey(key));
}

export function formatLongDate(key: string) {
  const date = parseDateKey(key);
  const label = `${weekdaysLong.format(date)} ${date.getDate()} ${monthsLong.format(date)}`;
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatRange(start: string, end: string) {
  const startDate = parseDateKey(start);
  const endDate = parseDateKey(end);
  const startMonth = monthShort(start);
  const endMonth = monthShort(end);

  if (startDate.getMonth() === endDate.getMonth()) {
    return `${startDate.getDate()} – ${endDate.getDate()} ${endMonth}`;
  }

  return `${startDate.getDate()} ${startMonth} – ${endDate.getDate()} ${endMonth}`;
}

export function formatDuration(minutes: number) {
  if (minutes <= 0) {
    return "0 min";
  }

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  if (hours === 0) {
    return `${rest} min`;
  }

  if (rest === 0) {
    return `${hours} h`;
  }

  return `${hours} h ${String(rest).padStart(2, "0")}`;
}

export function formatClock(minutes: number) {
  const safe = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safe / 60);
  const rest = safe % 60;
  return `${hours}:${String(rest).padStart(2, "0")}`;
}

export function toTimeFormat(value: string | null | undefined): TimeFormat {
  return value === "12h" ? "12h" : "24h";
}

export function formatTimeOfDay(minutes: number, format: TimeFormat) {
  const safe = ((Math.round(minutes) % (24 * 60)) + 24 * 60) % (24 * 60);
  const hours = Math.floor(safe / 60);
  const rest = String(safe % 60).padStart(2, "0");

  if (format === "24h") {
    return `${String(hours).padStart(2, "0")}:${rest}`;
  }

  const suffix = hours < 12 ? "am" : "pm";
  return `${hours % 12 || 12}:${rest}${suffix}`;
}

export function formatClockRange(
  startMinutes: number,
  durationMinutes: number,
  format: TimeFormat,
) {
  return `${formatTimeOfDay(startMinutes, format)} - ${formatTimeOfDay(
    startMinutes + durationMinutes,
    format,
  )}`;
}

export function formatHourLabel(hour: number, format: TimeFormat) {
  if (format === "24h") {
    return `${hour}h`;
  }

  return `${hour % 12 || 12}${hour % 24 < 12 ? "am" : "pm"}`;
}

export function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

export function isoToTime(iso: string) {
  const date = new Date(iso);
  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
}

export function dateAndTimeToIso(dateKey: string, time: string) {
  const date = parseDateKey(dateKey);
  const [hours, minutes] = time.split(":").map(Number);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

export function formatActualTime(seconds: number) {
  if (seconds <= 0) {
    return "0 min";
  }

  return formatDuration(Math.round(seconds / 60));
}
