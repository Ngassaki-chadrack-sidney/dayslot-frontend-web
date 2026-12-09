import type {
  CalendarEvent,
  Label,
  Priority,
  Task,
  TaskList,
  Tone,
} from "./planner-types";

export const STORAGE_KEY = "dayslot.planner.v1";
export const BRAIN_DUMP_ID = "dump";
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

export const lists: TaskList[] = [
  { id: "travail", name: "Travail", tone: "teal" },
  { id: "perso", name: "Perso", tone: "amber" },
  { id: "projet", name: "Projet site", tone: "purple" },
  { id: "courses", name: "Courses", tone: "lime" },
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
  return `${weekdaysLong.format(date)} ${date.getDate()} ${monthsLong.format(date)}`;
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

export function makeId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const labels = {
  travail: { name: "Travail", tone: "teal" },
  admin: { name: "Admin", tone: "blue" },
  sante: { name: "Santé", tone: "pink" },
  perso: { name: "Perso", tone: "amber" },
  projet: { name: "Projet", tone: "purple" },
  courses: { name: "Courses", tone: "lime" },
  lecture: { name: "Lecture", tone: "orange" },
} satisfies Record<string, Label>;

export function getInitialTasks(today: string): Task[] {
  const day = (offset: number) => addDaysToKey(today, offset);

  return [
    {
      id: "seed-demo",
      title: "Préparer la démo produit",
      listId: "travail",
      label: labels.travail,
      estimatedMinutes: 45,
      completed: false,
      scheduledDate: day(0),
      scheduledStart: "08:30",
      priority: "high",
    },
    {
      id: "seed-emails",
      title: "Répondre aux emails",
      listId: "travail",
      label: labels.admin,
      estimatedMinutes: 15,
      completed: true,
      scheduledDate: day(0),
      scheduledStart: "11:00",
    },
    {
      id: "seed-brief",
      title: "Relire le brief client",
      listId: "travail",
      label: labels.travail,
      estimatedMinutes: 25,
      completed: false,
      scheduledDate: day(0),
      scheduledStart: "14:00",
    },
    {
      id: "seed-sport",
      title: "Séance de sport",
      listId: "perso",
      label: labels.sante,
      estimatedMinutes: 45,
      completed: false,
      scheduledDate: day(0),
      scheduledStart: "18:00",
    },
    {
      id: "seed-dentiste",
      title: "Appeler le dentiste",
      listId: "perso",
      label: labels.sante,
      estimatedMinutes: 10,
      completed: false,
      scheduledDate: day(0),
    },
    {
      id: "seed-maquette",
      title: "Finaliser la maquette",
      listId: "projet",
      label: labels.projet,
      estimatedMinutes: 90,
      completed: false,
      scheduledDate: day(1),
      scheduledStart: "10:00",
      priority: "high",
    },
    {
      id: "seed-dentiste-rdv",
      title: "Rendez-vous dentiste",
      listId: "perso",
      label: labels.sante,
      estimatedMinutes: 60,
      completed: false,
      scheduledDate: day(1),
      scheduledStart: "14:00",
    },
    {
      id: "seed-courses",
      title: "Courses de la semaine",
      listId: "courses",
      label: labels.courses,
      estimatedMinutes: 40,
      completed: false,
      scheduledDate: day(1),
      scheduledStart: "17:30",
    },
    {
      id: "seed-retro",
      title: "Préparer la rétro",
      listId: "travail",
      label: labels.travail,
      estimatedMinutes: 30,
      completed: false,
      scheduledDate: day(2),
      scheduledStart: "09:30",
    },
    {
      id: "seed-train",
      title: "Réserver le train",
      listId: "perso",
      label: labels.perso,
      estimatedMinutes: 15,
      completed: false,
      scheduledDate: day(2),
    },
    {
      id: "seed-newsletter",
      title: "Rédiger la newsletter",
      listId: "travail",
      label: labels.lecture,
      estimatedMinutes: 50,
      completed: false,
      scheduledDate: day(3),
      scheduledStart: "10:00",
    },
    {
      id: "seed-photos",
      title: "Trier les photos",
      listId: "perso",
      label: labels.perso,
      estimatedMinutes: 35,
      completed: false,
      scheduledDate: day(3),
    },
    {
      id: "seed-point",
      title: "Point mensuel",
      listId: "travail",
      label: labels.travail,
      estimatedMinutes: 60,
      completed: false,
      scheduledDate: day(4),
      scheduledStart: "11:00",
      priority: "medium",
    },
    {
      id: "seed-lecture",
      title: "Lire 20 pages",
      listId: "perso",
      label: labels.lecture,
      estimatedMinutes: 25,
      completed: false,
      scheduledDate: day(4),
      scheduledStart: "20:00",
      priority: "low",
    },
    {
      id: "seed-bilan",
      title: "Bilan de la semaine",
      listId: "travail",
      label: labels.travail,
      estimatedMinutes: 30,
      completed: true,
      scheduledDate: day(-1),
      scheduledStart: "17:00",
    },
    {
      id: "seed-yoga",
      title: "Yoga",
      listId: "perso",
      label: labels.sante,
      estimatedMinutes: 30,
      completed: true,
      scheduledDate: day(-1),
      scheduledStart: "18:30",
    },
    {
      id: "seed-focus",
      title: "Idée : mode focus 25 min",
      listId: BRAIN_DUMP_ID,
      estimatedMinutes: 25,
      completed: false,
    },
    {
      id: "seed-voyage",
      title: "Trier les photos du voyage",
      listId: BRAIN_DUMP_ID,
      label: labels.perso,
      estimatedMinutes: 35,
      completed: false,
    },
    {
      id: "seed-coiffeur",
      title: "Réserver un créneau coiffeur",
      listId: BRAIN_DUMP_ID,
      estimatedMinutes: 10,
      completed: false,
    },
    {
      id: "seed-randonnee",
      title: "Préparer l'itinéraire de randonnée",
      listId: BRAIN_DUMP_ID,
      label: labels.perso,
      estimatedMinutes: 30,
      completed: false,
    },
    {
      id: "seed-cadeau",
      title: "Trouver un cadeau pour Léa",
      listId: BRAIN_DUMP_ID,
      label: labels.perso,
      completed: false,
    },
  ];
}

export function getInitialEvents(today: string): CalendarEvent[] {
  const day = (offset: number) => addDaysToKey(today, offset);

  return [
    {
      id: "event-equipe",
      title: "Point d'équipe",
      date: day(0),
      start: "09:30",
      end: "10:15",
      calendar: "Google · Travail",
    },
    {
      id: "event-dejeuner",
      title: "Déjeuner",
      date: day(0),
      start: "12:30",
      end: "13:30",
      calendar: "Apple · Perso",
    },
    {
      id: "event-revue",
      title: "Revue produit",
      date: day(1),
      start: "15:00",
      end: "16:00",
      calendar: "Google · Travail",
    },
    {
      id: "event-yoga",
      title: "Cours de yoga",
      date: day(2),
      start: "18:30",
      end: "19:30",
      calendar: "Apple · Santé",
    },
    {
      id: "event-standup",
      title: "Standup",
      date: day(3),
      start: "09:00",
      end: "09:15",
      calendar: "Google · Travail",
    },
  ];
}

export function loadStoredTasks() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as Task[]) : null;
  } catch {
    return null;
  }
}

export function persistTasks(tasks: Task[]) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    return;
  }
}
