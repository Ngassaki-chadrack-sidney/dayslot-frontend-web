import { generateKeyBetween } from "fractional-indexing";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/database.types";
import { isoToTime, listTones } from "@/components/planner/planner-data";

import type {
  Label,
  LabelRow,
  ListRow,
  PlannerData,
  Priority,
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
    };
  });
}

export function nextPosition(items: { position: string }[]): string {
  const last = [...items]
    .sort((a, b) => a.position.localeCompare(b.position))
    .at(-1);
  return generateKeyBetween(last?.position ?? null, null);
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
): Promise<PlannerData> {
  const [listsResult, labelsResult, tasksResult, settings] = await Promise.all([
    client
      .from("lists")
      .select("*")
      .is("deleted_at", null)
      .order("position"),
    client
      .from("labels")
      .select("*")
      .is("deleted_at", null)
      .order("name"),
    client
      .from("tasks")
      .select("*")
      .is("deleted_at", null)
      .order("position"),
    fetchSettings(client, userId),
  ]);

  if (listsResult.error) throw listsResult.error;
  if (labelsResult.error) throw labelsResult.error;
  if (tasksResult.error) throw tasksResult.error;

  const labelMap = new Map(labelsResult.data.map((row) => [row.id, row]));

  return {
    lists: listsResult.data,
    labels: labelsResult.data,
    tasks: tasksResult.data.map((row) => mapTask(row, labelMap)),
    settings,
  };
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
