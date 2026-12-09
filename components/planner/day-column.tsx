"use client";

import { ArrowRight, Plus, Sparkles } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

import {
  DAILY_CAPACITY_MINUTES,
  dayNumber,
  formatDuration,
  monthShort,
  weekdayShort,
} from "./planner-data";
import type { Task } from "./planner-types";
import { TaskCard } from "./task-card";

export function DayColumn({
  date,
  today,
  tasks,
  selected,
  onSelect,
  onToggle,
  onDelete,
  onDropTask,
  onAddTask,
  className,
}: {
  date: string;
  today: string;
  tasks: Task[];
  selected: boolean;
  onSelect: (date: string) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onDropTask: (id: string, date: string) => void;
  onAddTask: (date: string, title: string) => void;
  className?: string;
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [isOver, setIsOver] = useState(false);

  const isToday = date === today;
  const pending = tasks.filter((task) => !task.completed);
  const completed = tasks.filter((task) => task.completed);
  const totalMinutes = pending.reduce(
    (sum, task) => sum + (task.estimatedMinutes ?? 0),
    0,
  );
  const capacity = Math.min(
    100,
    Math.round((totalMinutes / DAILY_CAPACITY_MINUTES) * 100),
  );
  const capacityColor =
    totalMinutes > DAILY_CAPACITY_MINUTES
      ? "bg-destructive"
      : totalMinutes > DAILY_CAPACITY_MINUTES * 0.75
        ? "bg-amber-500"
        : "bg-primary";

  const sorted = [...pending].sort((a, b) =>
    (a.scheduledStart ?? "99:99").localeCompare(b.scheduledStart ?? "99:99"),
  );

  function submitDraft(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = draft.trim();
    if (!title) {
      return;
    }

    onAddTask(date, title);
    setDraft("");
  }

  return (
    <section
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setIsOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsOver(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setIsOver(false);
        const id = event.dataTransfer.getData("text/plain");
        if (id) {
          onDropTask(id, date);
        }
      }}
      className={cn(
        "relative flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border bg-card/55 transition-[border-color,box-shadow,background-color]",
        isToday ? "border-primary/25 bg-primary/[0.035]" : "border-border/65",
        selected && "ring-2 ring-primary/20",
        isOver && "border-primary/60 ring-2 ring-primary/40",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(date)}
        aria-pressed={selected}
        className="group flex w-full flex-col gap-2.5 border-b border-border/55 p-3 text-left transition-colors hover:bg-accent/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col">
            <span
              className={cn(
                "text-[10px] font-semibold uppercase tracking-[0.16em]",
                isToday ? "text-primary" : "text-muted-foreground",
              )}
            >
              {weekdayShort(date)}
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold leading-none tracking-tight">
                {dayNumber(date)}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {monthShort(date)}
              </span>
            </div>
          </div>

          {isToday ? (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-primary">
              Aujourd&apos;hui
            </span>
          ) : tasks.length > 0 ? (
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              {tasks.length}
            </span>
          ) : null}
        </div>

        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>
            {pending.length === 0
              ? "Journée libre"
              : `${pending.length} tâche${pending.length > 1 ? "s" : ""}${
                  completed.length > 0
                    ? ` · ${completed.length} faite${completed.length > 1 ? "s" : ""}`
                    : ""
                }`}
          </span>
          <span className="tabular-nums">
            {totalMinutes > 0 ? formatDuration(totalMinutes) : "—"}
          </span>
        </div>

        <div className="h-1 overflow-hidden rounded-full bg-muted">
          <div
            className={cn("h-full rounded-full transition-all", capacityColor)}
            style={{ width: `${capacity}%` }}
          />
        </div>
      </button>

      <div className="planner-scroll flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto p-2">
        {tasks.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/70 px-4 py-8 text-center">
            <span className="grid size-8 place-items-center rounded-full bg-primary/10 text-primary">
              <Sparkles className="size-4" />
            </span>
            <p className="text-xs text-muted-foreground">
              Rien de prévu. Glisse une tâche ici.
            </p>
          </div>
        ) : (
          <>
            {sorted.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onToggle={onToggle}
                onDelete={onDelete}
              />
            ))}

            {completed.length > 0 && (
              <div className="mt-1 flex items-center gap-2 px-1 py-1">
                <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground/70">
                  Terminées
                </span>
                <span className="h-px flex-1 bg-border/60" />
              </div>
            )}

            {completed.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onToggle={onToggle}
                onDelete={onDelete}
              />
            ))}
          </>
        )}
      </div>

      <div className="border-t border-border/55 p-1.5">
        {isAdding ? (
          <form
            onSubmit={submitDraft}
            className="flex items-center gap-1.5 rounded-lg border border-input bg-background px-2 shadow-sm focus-within:ring-1 focus-within:ring-ring"
          >
            <Plus className="size-3.5 shrink-0 text-muted-foreground" />
            <input
              autoFocus
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onBlur={() => {
                if (!draft.trim()) {
                  setIsAdding(false);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setDraft("");
                  setIsAdding(false);
                }
              }}
              placeholder="Nouvelle tâche"
              aria-label={`Ajouter une tâche le ${date}`}
              className="h-8 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/60"
            />
            <button
              type="submit"
              aria-label="Ajouter"
              className="grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowRight className="size-3.5" />
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus className="size-3.5" />
            Ajouter une tâche
          </button>
        )}
      </div>
    </section>
  );
}
