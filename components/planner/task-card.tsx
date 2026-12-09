"use client";

import { Flag, X } from "lucide-react";

import { cn } from "@/lib/utils";

import {
  formatClock,
  formatTime12,
  priorityStyles,
  toneStyles,
} from "./planner-data";
import type { Task } from "./planner-types";
import { TaskCheckbox } from "./task-checkbox";

export function TaskCard({
  task,
  onToggle,
  onDelete,
}: {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const tone = task.label ? toneStyles[task.label.tone] : null;
  const priority = task.priority ? priorityStyles[task.priority] : null;
  const hasMeta = Boolean(task.label) || Boolean(task.scheduledStart);

  return (
    <article
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", task.id);
        event.dataTransfer.effectAllowed = "move";
      }}
      className={cn(
        "group relative cursor-grab rounded-xl border border-border/70 bg-card px-2.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-[border-color,box-shadow] duration-150 hover:border-border hover:shadow-sm active:cursor-grabbing",
        task.completed && "bg-card/60",
      )}
    >
      <div className="flex items-start gap-2.5">
        <TaskCheckbox
          checked={task.completed}
          onToggle={() => onToggle(task.id)}
          label={
            task.completed
              ? `Rouvrir « ${task.title} »`
              : `Terminer « ${task.title} »`
          }
          className="mt-0.5"
        />

        <div className="min-w-0 flex-1 pr-9">
          <p
            className={cn(
              "break-words text-[13px] leading-snug text-foreground",
              task.completed && "text-muted-foreground line-through",
            )}
          >
            {task.title}
          </p>

          {hasMeta && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
              {task.label && tone && (
                <span className="inline-flex items-center gap-1.5">
                  <span className={cn("size-1.5 rounded-full", tone.dot)} />
                  {task.label.name}
                </span>
              )}
              {task.scheduledStart && (
                <span className="tabular-nums">
                  {formatTime12(task.scheduledStart)}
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

      {task.estimatedMinutes ? (
        <span className="absolute right-2 top-2 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground group-hover:hidden">
          {formatClock(task.estimatedMinutes)}
        </span>
      ) : null}

      <button
        type="button"
        onClick={() => onDelete(task.id)}
        aria-label={`Supprimer « ${task.title} »`}
        className="absolute right-1.5 top-1.5 hidden size-6 place-items-center rounded-md bg-card text-muted-foreground/60 transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:grid focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:grid"
      >
        <X className="size-3.5" />
      </button>
    </article>
  );
}
