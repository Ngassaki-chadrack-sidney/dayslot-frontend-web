"use client";

import { CheckCircle2, Circle, Clock3, Flag, Timer, X } from "lucide-react";

import { cn } from "@/lib/utils";

import {
  formatDuration,
  priorityStyles,
  toneStyles,
} from "./planner-data";
import type { Task } from "./planner-types";

export function TaskCard({
  task,
  onToggle,
  onDelete,
}: {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const label = task.label ? toneStyles[task.label.tone] : null;
  const priority = task.priority ? priorityStyles[task.priority] : null;
  const hasMeta =
    Boolean(task.label) ||
    Boolean(task.estimatedMinutes) ||
    Boolean(task.priority) ||
    Boolean(task.scheduledStart);

  return (
    <article
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", task.id);
        event.dataTransfer.effectAllowed = "move";
      }}
      className={cn(
        "group relative cursor-grab rounded-xl border border-border/70 bg-card px-2.5 py-2.5 shadow-[0_1px_0_rgba(15,23,42,0.03)] transition-[border-color,box-shadow,background-color,transform] duration-150 hover:border-border hover:shadow-sm active:cursor-grabbing",
        task.completed && "bg-card/60",
      )}
    >
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          onClick={() => onToggle(task.id)}
          aria-label={
            task.completed
              ? `Rouvrir « ${task.title} »`
              : `Terminer « ${task.title} »`
          }
          aria-pressed={task.completed}
          className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-muted-foreground/70 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
        >
          {task.completed ? (
            <CheckCircle2 className="size-5 text-primary" />
          ) : (
            <Circle className="size-4" />
          )}
        </button>

        <div className="min-w-0 flex-1 pr-4">
          <p
            className={cn(
              "break-words text-sm leading-snug",
              task.completed && "text-muted-foreground line-through",
            )}
          >
            {task.title}
          </p>

          {hasMeta && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
              {task.scheduledStart && (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock3 className="size-3" />
                  {task.scheduledStart}
                </span>
              )}
              {task.label && label && (
                <span className="inline-flex items-center gap-1">
                  <span className={cn("size-1.5 rounded-full", label.dot)} />
                  {task.label.name}
                </span>
              )}
              {task.estimatedMinutes && (
                <span className="inline-flex items-center gap-0.5">
                  <Timer className="size-3" />
                  {formatDuration(task.estimatedMinutes)}
                </span>
              )}
              {task.priority && priority && (
                <span
                  title={priority.label}
                  aria-label={priority.label}
                  className={cn("inline-flex", priority.className)}
                >
                  <Flag className="size-3 fill-current" />
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onDelete(task.id)}
        aria-label={`Supprimer « ${task.title} »`}
        className="absolute right-1 top-1 grid size-6 place-items-center rounded-md text-muted-foreground/50 opacity-60 transition-[opacity,color,background-color] hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 sm:opacity-0"
      >
        <X className="size-3.5" />
      </button>
    </article>
  );
}
