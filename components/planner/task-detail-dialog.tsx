"use client";

import {
  CalendarDays,
  Clock3,
  Flag,
  Folder,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import {
  folderForTask,
  formatLongDate,
  priorityStyles,
  toneStyles,
} from "./planner-data";
import type {
  LabelRow,
  Priority,
  Task,
  TaskDetails,
  TaskList,
} from "./planner-types";

const DURATIONS = [15, 30, 45, 60, 90, 120, 180, 240];

export function TaskDetailDialog({
  task,
  labels,
  lists,
  today,
  onClose,
  onSave,
  onDelete,
}: {
  task: Task;
  labels: LabelRow[];
  lists: TaskList[];
  today: string;
  onClose: () => void;
  onSave: (id: string, details: TaskDetails) => Promise<void>;
  onDelete: (id: string) => void;
}) {
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes ?? "");
  const [date, setDate] = useState(task.scheduledDate ?? "");
  const [start, setStart] = useState(task.scheduledStart ?? "");
  const [duration, setDuration] = useState(
    String(task.durationMinutes ?? task.estimatedMinutes ?? 30),
  );
  const [estimated, setEstimated] = useState(
    task.estimatedMinutes ? String(task.estimatedMinutes) : "",
  );
  const [priority, setPriority] = useState<Priority | "none">(
    task.priority ?? "none",
  );
  const [labelId, setLabelId] = useState(task.labelId ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const folder = folderForTask(task, lists);
  const visibleFolder = folder && !folder.isBrainDump ? folder : undefined;
  const folderTone = visibleFolder ? toneStyles[visibleFolder.tone] : null;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const durationOptions = DURATIONS.includes(Number(duration))
    ? DURATIONS
    : [...DURATIONS, Number(duration)].sort((a, b) => a - b);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const trimmed = title.trim();
    if (!trimmed) {
      setError("Donne un nom à la tâche.");
      return;
    }

    const scheduledDate = date || null;
    const scheduledStart = start || null;

    setSaving(true);
    setError(null);
    try {
      await onSave(task.id, {
        title: trimmed,
        notes: notes.trim() ? notes : null,
        scheduledDate,
        scheduledStart: scheduledDate ? scheduledStart : null,
        durationMinutes: scheduledStart ? Number(duration) || 30 : null,
        estimatedMinutes: estimated ? Number(estimated) || null : null,
        priority: priority === "none" ? undefined : priority,
        labelId: labelId || null,
      });
      onClose();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Impossible d'enregistrer.",
      );
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Fermer les détails"
        onClick={onClose}
        className="absolute inset-0 bg-background/70 backdrop-blur-sm"
      />

      <form
        role="dialog"
        aria-modal="true"
        aria-label={`Détails de ${task.title}`}
        onSubmit={handleSubmit}
        className="ds-rise-sm relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-border bg-background shadow-2xl sm:max-w-md sm:rounded-2xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Détails
            </p>
            <p className="truncate text-[13px] text-muted-foreground">
              {task.scheduledDate
                ? formatLongDate(task.scheduledDate)
                : "Sans date"}
            </p>
            {visibleFolder && folderTone ? (
              <span
                title={`Dossier : ${visibleFolder.name}`}
                className={cn(
                  "mt-1 inline-flex max-w-full items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium",
                  folderTone.soft,
                  folderTone.text,
                )}
              >
                <Folder className="size-2.5 shrink-0" />
                <span className="truncate">
                  {visibleFolder.emoji
                    ? `${visibleFolder.emoji} ${visibleFolder.name}`
                    : visibleFolder.name}
                </span>
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-4" />
          </button>
        </header>

        <div className="planner-scroll flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="task-title">Nom de la tâche</Label>
            <Input
              id="task-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Que veux-tu faire ?"
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="task-notes">Détails</Label>
            <textarea
              id="task-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={4}
              placeholder="Ajoute des notes, un lien, une checklist…"
              className="flex min-h-[96px] w-full resize-y rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="task-date" className="flex items-center gap-1.5">
                <CalendarDays className="size-3.5 text-muted-foreground" />
                Date
              </Label>
              <Input
                id="task-date"
                type="date"
                value={date}
                onChange={(event) => {
                  setDate(event.target.value);
                  if (!event.target.value) setStart("");
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="task-start" className="flex items-center gap-1.5">
                <Clock3 className="size-3.5 text-muted-foreground" />
                Heure
              </Label>
              <Input
                id="task-start"
                type="time"
                value={start}
                disabled={!date}
                onChange={(event) => {
                  const value = event.target.value;
                  setStart(value);
                  if (value && !date) setDate(today);
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="task-duration">Durée</Label>
              <select
                id="task-duration"
                value={duration}
                disabled={!start}
                onChange={(event) => setDuration(event.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                {durationOptions.map((option) => (
                  <option key={option} value={option}>
                    {option >= 60
                      ? `${Math.floor(option / 60)} h${
                          option % 60 ? ` ${option % 60}` : ""
                        }`
                      : `${option} min`}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="task-estimate">Estimé (min)</Label>
              <Input
                id="task-estimate"
                type="number"
                min={0}
                max={1440}
                inputMode="numeric"
                value={estimated}
                onChange={(event) => setEstimated(event.target.value)}
                placeholder="30"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="task-priority"
                className="flex items-center gap-1.5"
              >
                <Flag className="size-3.5 text-muted-foreground" />
                Priorité
              </Label>
              <select
                id="task-priority"
                value={priority}
                onChange={(event) =>
                  setPriority(event.target.value as Priority | "none")
                }
                className={cn(
                  "flex h-9 w-full rounded-md border border-input bg-background px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                  priority !== "none" && priorityStyles[priority].className,
                )}
              >
                <option value="none">Aucune</option>
                <option value="low">Basse</option>
                <option value="medium">Moyenne</option>
                <option value="high">Haute</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="task-label" className="flex items-center gap-1.5">
                <Tag className="size-3.5 text-muted-foreground" />
                Label
              </Label>
              <select
                id="task-label"
                value={labelId}
                onChange={(event) => setLabelId(event.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">Aucun</option>
                {labels.map((label) => (
                  <option key={label.id} value={label.id}>
                    {label.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {labelId && labels.find((label) => label.id === labelId) ? (
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  toneStyles[
                    (labels.find((label) => label.id === labelId)?.color ??
                      "gray") as keyof typeof toneStyles
                  ]?.dot ?? "bg-slate-400",
                )}
              />
              Label appliqué
            </div>
          ) : null}

          {error && (
            <p
              role="alert"
              className="text-[12px] font-medium text-destructive"
            >
              {error}
            </p>
          )}
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-border/60 px-4 py-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              onDelete(task.id);
              onClose();
            }}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
            Supprimer
          </Button>

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </div>
        </footer>
      </form>
    </div>
  );
}
