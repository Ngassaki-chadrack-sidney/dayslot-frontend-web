import type { Priority, Tone } from "./planner-types";

export const DAY_COUNT = 7;
export const TIMEBOX_START = 8;
export const TIMEBOX_END = 20;
export const PIXELS_PER_HOUR = 62;
export const DAILY_CAPACITY_MINUTES = 360;

export const toneStyles: Record<
  Tone,
  { dot: string; text: string; soft: string; border: string }
> = {
  teal: {
    dot: "bg-teal-500",
    text: "text-teal-700 dark:text-teal-300",
    soft: "bg-teal-500/10",
    border: "border-teal-500/25",
  },
  blue: {
    dot: "bg-sky-500",
    text: "text-sky-700 dark:text-sky-300",
    soft: "bg-sky-500/10",
    border: "border-sky-500/25",
  },
  purple: {
    dot: "bg-violet-500",
    text: "text-violet-700 dark:text-violet-300",
    soft: "bg-violet-500/10",
    border: "border-violet-500/25",
  },
  amber: {
    dot: "bg-amber-500",
    text: "text-amber-700 dark:text-amber-300",
    soft: "bg-amber-500/10",
    border: "border-amber-500/25",
  },
  lime: {
    dot: "bg-lime-500",
    text: "text-lime-700 dark:text-lime-300",
    soft: "bg-lime-500/10",
    border: "border-lime-500/25",
  },
  pink: {
    dot: "bg-pink-500",
    text: "text-pink-700 dark:text-pink-300",
    soft: "bg-pink-500/10",
    border: "border-pink-500/25",
  },
  orange: {
    dot: "bg-orange-500",
    text: "text-orange-700 dark:text-orange-300",
    soft: "bg-orange-500/10",
    border: "border-orange-500/25",
  },
  gray: {
    dot: "bg-slate-400",
    text: "text-slate-600 dark:text-slate-300",
    soft: "bg-slate-500/10",
    border: "border-slate-500/25",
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
