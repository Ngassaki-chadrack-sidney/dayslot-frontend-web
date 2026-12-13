import type { Database } from "@/lib/supabase/database.types";

export type TaskRow = Database["public"]["Tables"]["tasks"]["Row"];
export type TaskInsert = Database["public"]["Tables"]["tasks"]["Insert"];
export type TaskUpdate = Database["public"]["Tables"]["tasks"]["Update"];
export type ListRow = Database["public"]["Tables"]["lists"]["Row"];
export type ListUpdate = Database["public"]["Tables"]["lists"]["Update"];
export type LabelRow = Database["public"]["Tables"]["labels"]["Row"];
export type SubtaskRow = Database["public"]["Tables"]["subtasks"]["Row"];
export type UserSettingsRow =
  Database["public"]["Tables"]["user_settings"]["Row"];
export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type CalendarAccountRow =
  Database["public"]["Tables"]["calendar_accounts"]["Row"];
export type CalendarRow = Database["public"]["Tables"]["calendars"]["Row"];
export type CalendarEventRow =
  Database["public"]["Tables"]["calendar_events"]["Row"];

export type Tone =
  "teal" | "blue" | "purple" | "amber" | "lime" | "pink" | "orange" | "gray";

export type Priority = "high" | "medium" | "low";

export type Label = {
  name: string;
  tone: Tone;
};

export type Task = {
  id: string;
  title: string;
  notes?: string;
  listId?: string;
  labelId?: string;
  label?: Label;
  estimatedMinutes?: number;
  actualSeconds: number;
  completed: boolean;
  scheduledDate?: string;
  scheduledStart?: string;
  durationMinutes?: number;
  originListId?: string;
  priority?: Priority;
  dueAt?: string;
  position: string;
  version: number;
  subtaskCount?: number;
  subtaskDoneCount?: number;
};

export type TaskList = {
  id: string;
  name: string;
  tone: Tone;
  emoji?: string;
  isBrainDump?: boolean;
  collapsed: boolean;
};

export type CalendarEvent = {
  id: string;
  title: string;
  date: string;
  start: string;
  end: string;
  calendar: string;
  color?: string;
  source?: "server" | "ics";
  allDay?: boolean;
  readOnly?: boolean;
};

export type TaskDetails = {
  title: string;
  notes: string | null;
  scheduledDate: string | null;
  scheduledStart: string | null;
  durationMinutes: number | null;
  estimatedMinutes: number | null;
  priority: Priority | undefined;
  labelId: string | null;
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
      color?: string;
    };

export type PlannerData = {
  lists: ListRow[];
  labels: LabelRow[];
  tasks: Task[];
  settings: UserSettingsRow;
  profile: ProfileRow;
};
