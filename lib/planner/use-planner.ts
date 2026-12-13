"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { dateAndTimeToIso } from "@/components/planner/planner-data";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

import {
  createList as createListRow,
  createTask as createTaskRow,
  fetchPlannerData,
  mapLists,
  mapTask,
  moveTask,
  nextPosition,
  priorityToNumber,
  reassignListTasks,
  setTaskCompleted,
  softDeleteList,
  softDeleteTask,
  updateList as updateListRow,
  updateProfile as updateProfileRow,
  updateSettings as updateSettingsRow,
  updateTask as updateTaskRow,
} from "./api";
import type { PlannerData, Task, TaskDetails, TaskUpdate } from "./types";

function errorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }
  return "Une erreur est survenue.";
}

export function usePlanner(userId: string, today: string) {
  const [supabase] = useState(() => createClient());
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => ["planner", userId] as const, [userId]);

  const query = useQuery({
    queryKey,
    queryFn: () => fetchPlannerData(supabase, userId, today),
    staleTime: 30_000,
  });

  const data = query.data;
  const lists = useMemo(() => (data ? mapLists(data.lists) : []), [data]);
  const brainDumpId = lists.find((list) => list.isBrainDump)?.id;

  useEffect(() => {
    const channel = supabase
      .channel(`planner-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks" },
        () => {
          queryClient.invalidateQueries({ queryKey });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lists" },
        () => {
          queryClient.invalidateQueries({ queryKey });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "labels" },
        () => {
          queryClient.invalidateQueries({ queryKey });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient, queryKey, supabase, userId]);

  function snapshot() {
    return queryClient.getQueryData<PlannerData>(queryKey);
  }

  function patchCache(updater: (current: PlannerData) => PlannerData) {
    queryClient.setQueryData<PlannerData>(queryKey, (current) =>
      current ? updater(current) : current,
    );
  }

  function labelMap(items: PlannerData["labels"]) {
    return new Map(items.map((row) => [row.id, row]));
  }

  async function addTask(date: string, title: string) {
    const current = snapshot();
    if (!current) return;

    const position = nextPosition(
      current.tasks.filter((task) => task.scheduledDate === date),
    );
    const tempId = `temp-${crypto.randomUUID()}`;
    const previous = current;
    const temp: Task = {
      id: tempId,
      title,
      completed: false,
      scheduledDate: date,
      position,
      actualSeconds: 0,
      version: 0,
    };

    patchCache((value) => ({ ...value, tasks: [...value.tasks, temp] }));

    try {
      const row = await createTaskRow(supabase, userId, {
        title,
        position,
        scheduledDate: date,
      });
      patchCache((value) => ({
        ...value,
        tasks: value.tasks.map((task) =>
          task.id === tempId ? mapTask(row, labelMap(value.labels)) : task,
        ),
      }));
    } catch (error) {
      queryClient.setQueryData(queryKey, previous);
      toast.error("Impossible d'ajouter la tâche", {
        description: errorMessage(error),
      });
    }
  }

  async function addDumpTask(title: string) {
    const current = snapshot();
    if (!current || !brainDumpId) return;

    const position = nextPosition(
      current.tasks.filter(
        (task) => task.listId === brainDumpId && !task.scheduledDate,
      ),
    );
    const tempId = `temp-${crypto.randomUUID()}`;
    const previous = current;
    const temp: Task = {
      id: tempId,
      title,
      listId: brainDumpId,
      completed: false,
      position,
      actualSeconds: 0,
      version: 0,
    };

    patchCache((value) => ({ ...value, tasks: [...value.tasks, temp] }));

    try {
      const row = await createTaskRow(supabase, userId, {
        title,
        position,
        listId: brainDumpId,
      });
      patchCache((value) => ({
        ...value,
        tasks: value.tasks.map((task) =>
          task.id === tempId ? mapTask(row, labelMap(value.labels)) : task,
        ),
      }));
    } catch (error) {
      queryClient.setQueryData(queryKey, previous);
      toast.error("Impossible d'ajouter au Brain dump", {
        description: errorMessage(error),
      });
    }
  }

  async function toggleTask(id: string) {
    if (id.startsWith("temp-")) return;

    const current = snapshot();
    const task = current?.tasks.find((item) => item.id === id);
    if (!current || !task) return;

    const completed = !task.completed;
    patchCache((value) => ({
      ...value,
      tasks: value.tasks.map((item) =>
        item.id === id ? { ...item, completed } : item,
      ),
    }));

    try {
      await setTaskCompleted(supabase, id, completed);
    } catch (error) {
      patchCache((value) => ({
        ...value,
        tasks: value.tasks.map((item) =>
          item.id === id ? { ...item, completed: !completed } : item,
        ),
      }));
      toast.error("Impossible de mettre à jour la tâche", {
        description: errorMessage(error),
      });
    } finally {
      queryClient.invalidateQueries({ queryKey });
    }
  }

  async function deleteTask(id: string) {
    if (id.startsWith("temp-")) return;

    const previous = snapshot();
    patchCache((value) => ({
      ...value,
      tasks: value.tasks.filter((task) => task.id !== id),
    }));

    try {
      await softDeleteTask(supabase, id);
    } catch (error) {
      if (previous) {
        queryClient.setQueryData(queryKey, previous);
      }
      toast.error("Impossible de supprimer la tâche", {
        description: errorMessage(error),
      });
    }
  }

  async function moveTaskToDay(id: string, date: string) {
    const current = snapshot();
    const task = current?.tasks.find((item) => item.id === id);
    if (!current || !task) return;

    const position = nextPosition(
      current.tasks.filter((item) => item.scheduledDate === date),
    );
    const previous = current;

    patchCache((value) => ({
      ...value,
      tasks: value.tasks.map((item) =>
        item.id === id
          ? {
              ...item,
              listId: undefined,
              originListId: item.listId ?? item.originListId,
              scheduledDate: date,
              scheduledStart: undefined,
              durationMinutes: undefined,
              position,
            }
          : item,
      ),
    }));

    try {
      await moveTask(supabase, task, { kind: "day", date, position });
    } catch (error) {
      queryClient.setQueryData(queryKey, previous);
      toast.error("Impossible de déplacer la tâche", {
        description: errorMessage(error),
      });
    }
  }

  async function scheduleToToday(id: string) {
    await moveTaskToDay(id, today);
  }

  async function scheduleTask(id: string, date: string, start: string) {
    const current = snapshot();
    const task = current?.tasks.find((item) => item.id === id);
    if (!current || !task) return;

    const durationMinutes = task.durationMinutes ?? task.estimatedMinutes ?? 30;
    const previous = current;

    patchCache((value) => ({
      ...value,
      tasks: value.tasks.map((item) =>
        item.id === id
          ? {
              ...item,
              listId: undefined,
              originListId: item.listId ?? item.originListId,
              scheduledDate: date,
              scheduledStart: start,
              durationMinutes,
            }
          : item,
      ),
    }));

    try {
      await moveTask(supabase, task, {
        kind: "timebox",
        date,
        start: dateAndTimeToIso(date, start),
        durationMinutes,
      });
    } catch (error) {
      queryClient.setQueryData(queryKey, previous);
      toast.error("Impossible de planifier la tâche", {
        description: errorMessage(error),
      });
    }
  }

  async function updateTask(id: string, patch: TaskUpdate) {
    const previous = snapshot();
    try {
      const row = await updateTaskRow(supabase, id, patch);
      patchCache((value) => ({
        ...value,
        tasks: value.tasks.map((task) =>
          task.id === id ? mapTask(row, labelMap(value.labels)) : task,
        ),
      }));
    } catch (error) {
      if (previous) {
        queryClient.setQueryData(queryKey, previous);
      }
      toast.error("Impossible de modifier la tâche", {
        description: errorMessage(error),
      });
    }
  }

  async function saveTaskDetails(id: string, details: TaskDetails) {
    const current = snapshot();
    const task = current?.tasks.find((item) => item.id === id);
    if (!current || !task) return;

    const title = details.title.trim();
    if (!title) {
      throw new Error("Le titre est requis.");
    }

    const scheduledDate = details.scheduledDate || null;
    const scheduledStart =
      details.scheduledStart && scheduledDate
        ? dateAndTimeToIso(scheduledDate, details.scheduledStart)
        : null;
    const originListId = task.listId ?? task.originListId ?? null;

    const patch: TaskUpdate = {
      title,
      notes: details.notes && details.notes.trim() ? details.notes : null,
      scheduled_date: scheduledDate,
      scheduled_start: scheduledStart,
      scheduled_duration_minutes: scheduledStart
        ? (details.durationMinutes ??
          task.durationMinutes ??
          task.estimatedMinutes ??
          30)
        : null,
      estimated_minutes: details.estimatedMinutes ?? null,
      priority: priorityToNumber(details.priority),
      label_id: details.labelId || null,
    };

    if (scheduledDate) {
      patch.list_id = null;
      patch.origin_list_id = originListId;
    } else {
      patch.list_id = originListId ?? brainDumpId ?? null;
      patch.origin_list_id = null;
    }

    try {
      const row = await updateTaskRow(supabase, id, patch);
      patchCache((value) => ({
        ...value,
        tasks: value.tasks.map((item) =>
          item.id === id ? mapTask(row, labelMap(value.labels)) : item,
        ),
      }));
    } catch (error) {
      toast.error("Impossible d'enregistrer la tâche", {
        description: errorMessage(error),
      });
      throw error;
    }
  }

  async function createList(name: string) {
    const current = snapshot();
    const trimmed = name.trim();
    if (!current || !trimmed) return;

    try {
      await createListRow(supabase, userId, {
        name: trimmed,
        position: nextPosition(current.lists),
      });
      await queryClient.invalidateQueries({ queryKey });
      toast.success(`Liste « ${trimmed} » créée`);
    } catch (error) {
      toast.error("Impossible de créer la liste", {
        description: errorMessage(error),
      });
    }
  }

  async function renameList(id: string, name: string) {
    const trimmed = name.trim();
    if (!trimmed || trimmed.length > 80) return;

    const previous = snapshot();
    patchCache((value) => ({
      ...value,
      lists: value.lists.map((list) =>
        list.id === id ? { ...list, name: trimmed } : list,
      ),
    }));

    try {
      await updateListRow(supabase, id, { name: trimmed });
    } catch (error) {
      if (previous) {
        queryClient.setQueryData(queryKey, previous);
      }
      toast.error("Impossible de renommer le dossier", {
        description: errorMessage(error),
      });
    }
  }

  async function setListCollapsed(id: string, collapsed: boolean) {
    const previous = snapshot();
    patchCache((value) => ({
      ...value,
      lists: value.lists.map((list) =>
        list.id === id ? { ...list, collapsed } : list,
      ),
    }));

    try {
      await updateListRow(supabase, id, { collapsed });
    } catch (error) {
      if (previous) {
        queryClient.setQueryData(queryKey, previous);
      }
      toast.error("Impossible de mettre à jour le dossier", {
        description: errorMessage(error),
      });
    }
  }

  async function setListEmoji(id: string, emoji: string | null) {
    const previous = snapshot();
    patchCache((value) => ({
      ...value,
      lists: value.lists.map((list) =>
        list.id === id ? { ...list, emoji } : list,
      ),
    }));

    try {
      await updateListRow(supabase, id, { emoji });
    } catch (error) {
      if (previous) {
        queryClient.setQueryData(queryKey, previous);
      }
      toast.error("Impossible de modifier l'emoji du dossier", {
        description: errorMessage(error),
      });
    }
  }

  async function addListTask(listId: string, title: string) {
    const current = snapshot();
    if (!current) return;

    const position = nextPosition(
      current.tasks.filter(
        (task) => task.listId === listId && !task.scheduledDate,
      ),
    );
    const tempId = `temp-${crypto.randomUUID()}`;
    const previous = current;
    const temp: Task = {
      id: tempId,
      title,
      listId,
      completed: false,
      position,
      actualSeconds: 0,
      version: 0,
    };

    patchCache((value) => ({ ...value, tasks: [...value.tasks, temp] }));

    try {
      const row = await createTaskRow(supabase, userId, {
        title,
        position,
        listId,
      });
      patchCache((value) => ({
        ...value,
        tasks: value.tasks.map((task) =>
          task.id === tempId ? mapTask(row, labelMap(value.labels)) : task,
        ),
      }));
    } catch (error) {
      queryClient.setQueryData(queryKey, previous);
      toast.error("Impossible d'ajouter la tâche au dossier", {
        description: errorMessage(error),
      });
    }
  }

  async function moveTaskToList(id: string, listId: string) {
    const current = snapshot();
    const task = current?.tasks.find((item) => item.id === id);
    if (!current || !task || task.listId === listId) return;

    const position = nextPosition(
      current.tasks.filter(
        (item) => item.listId === listId && !item.scheduledDate,
      ),
    );
    const previous = current;

    patchCache((value) => ({
      ...value,
      tasks: value.tasks.map((item) =>
        item.id === id
          ? {
              ...item,
              listId,
              originListId: undefined,
              scheduledDate: undefined,
              scheduledStart: undefined,
              durationMinutes: undefined,
              position,
            }
          : item,
      ),
    }));

    try {
      await moveTask(supabase, task, { kind: "list", listId, position });
    } catch (error) {
      queryClient.setQueryData(queryKey, previous);
      toast.error("Impossible de déplacer la tâche", {
        description: errorMessage(error),
      });
    }
  }

  async function deleteList(id: string) {
    const current = snapshot();
    if (!current || !brainDumpId || id === brainDumpId) return;

    const previous = current;
    const targetListId = brainDumpId;

    patchCache((value) => ({
      ...value,
      lists: value.lists.filter((list) => list.id !== id),
      tasks: targetListId
        ? value.tasks.map((task) => ({
            ...task,
            listId: task.listId === id ? targetListId : task.listId,
            originListId:
              task.originListId === id ? targetListId : task.originListId,
          }))
        : value.tasks,
    }));

    try {
      if (targetListId) {
        await reassignListTasks(supabase, id, targetListId);
      }
      await softDeleteList(supabase, id);
      await queryClient.invalidateQueries({ queryKey });
    } catch (error) {
      if (previous) {
        queryClient.setQueryData(queryKey, previous);
      }
      toast.error("Impossible de supprimer la liste", {
        description: errorMessage(error),
      });
    }
  }

  async function saveAccountSettings(
    profilePatch: Database["public"]["Tables"]["profiles"]["Update"],
    settingsPatch: Database["public"]["Tables"]["user_settings"]["Update"],
  ) {
    try {
      await Promise.all([
        updateProfileRow(supabase, userId, profilePatch),
        updateSettingsRow(supabase, userId, settingsPatch),
      ]);
      await queryClient.invalidateQueries({ queryKey });
      toast.success("Paramètres enregistrés");
    } catch (error) {
      toast.error("Impossible d'enregistrer les paramètres", {
        description: errorMessage(error),
      });
      throw error;
    }
  }

  return {
    tasks: data?.tasks ?? [],
    lists,
    labels: data?.labels ?? [],
    settings: data?.settings,
    profile: data?.profile,
    brainDumpId,
    isPending: query.isPending,
    error: query.error,
    refetch: query.refetch,
    addTask,
    addDumpTask,
    toggleTask,
    deleteTask,
    moveTaskToDay,
    scheduleToToday,
    scheduleTask,
    updateTask,
    saveTaskDetails,
    createList,
    renameList,
    setListCollapsed,
    setListEmoji,
    addListTask,
    moveTaskToList,
    deleteList,
    saveAccountSettings,
  };
}
