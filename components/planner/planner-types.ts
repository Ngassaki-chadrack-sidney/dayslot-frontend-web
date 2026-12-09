export type Tone =
  | "teal"
  | "blue"
  | "purple"
  | "amber"
  | "lime"
  | "pink"
  | "orange"
  | "gray";

export type Priority = "high" | "medium" | "low";

export type Label = {
  name: string;
  tone: Tone;
};

export type Task = {
  id: string;
  title: string;
  listId: string;
  label?: Label;
  estimatedMinutes?: number;
  completed: boolean;
  scheduledDate?: string;
  scheduledStart?: string;
  durationMinutes?: number;
  priority?: Priority;
};

export type TaskList = {
  id: string;
  name: string;
  tone: Tone;
};

export type CalendarEvent = {
  id: string;
  title: string;
  date: string;
  start: string;
  end: string;
  calendar: string;
};

export type PlannerBlock =
  | {
      kind: "task";
      id: string;
      title: string;
      start: number;
      duration: number;
      tone: Tone;
      completed: boolean;
    }
  | {
      kind: "event";
      id: string;
      title: string;
      start: number;
      duration: number;
      calendar: string;
    };
