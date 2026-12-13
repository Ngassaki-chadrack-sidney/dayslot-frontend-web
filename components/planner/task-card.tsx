"use client";

import { Flag, Folder, Pencil, X } from "lucide-react";
import { useRef } from "react";

import { cn } from "@/lib/utils";

import {
  formatClock,
  formatTimeOfDay,
  priorityStyles,
  timeToMinutes,
  toneStyles,
  type TimeFormat,
} from "./planner-data";
import type { Task, TaskList } from "./planner-types";
import { TaskCheckbox } from "./task-checkbox";

export function TaskCard({
  task,
  folder,
  onToggle,
  onDelete,
  onOpen,
  timeFormat,
}: {
  task: Task;
  folder?: TaskList;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onOpen?: (id: string) => void;
  timeFormat: TimeFormat;
}) {
  const draggingRef = useRef(false);
  const tone = task.label ? toneStyles[task.label.tone] : null;
  const priority = task.priority ? priorityStyles[task.priority] : null;
  const visibleFolder = folder && !folder.isBrainDump ? folder : undefined;
  const folderTone = visibleFolder ? toneStyles[visibleFolder.tone] : null;
  const hasMeta =
    Boolean(task.label) ||
    Boolean(task.scheduledStart) ||
    Boolean(visibleFolder);

  return (
    <article
      draggable
      onClick={(event) => {
        if (draggingRef.current) {
          draggingRef.current = false;
          return;
        }
        if ((event.target as HTMLElement).closest("button")) {
          return;
        }
        onOpen?.(task.id);
      }}
      onDragStart={(event) => {
        draggingRef.current = true;
        event.dataTransfer.setData("text/plain", task.id);
        event.dataTransfer.effectAllowed = "move";
      }}
      onDragEnd={() => {
        window.setTimeout(() => {
          draggingRef.current = false;
        }, 0);
      }}
      className={cn(
        "group relative cursor-grab rounded-xl border border-border/70 bg-card px-2.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-[border-color,box-shadow] duration-150 hover:border-border hover:shadow-sm active:cursor-grabbing",
        onOpen && "cursor-pointer",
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

        <div className="min-w-0 flex-1 pr-14">
          <p
            className={cn(
              "break-words text-[13px] leading-snug text-foreground",
              task.completed && "text-muted-foreground line-through",
            )}
          >
            {task.title}
          </p>

          {task.notes ? (
            <p className="mt-1 line-clamp-2 whitespace-pre-line break-words text-[11px] leading-snug text-muted-foreground">
              {task.notes}
            </p>
          ) : null}

          {hasMeta && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
              {visibleFolder && folderTone && (
                <span
                  title={`Dossier : ${visibleFolder.name}`}
                  className={cn(
                    "inline-flex max-w-full items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium",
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
              )}
              {task.label && tone && (
                <span className="inline-flex items-center gap-1.5">
                  <span className={cn("size-1.5 rounded-full", tone.dot)} />
                  {task.label.name}
                </span>
              )}
              {task.scheduledStart && (
                <span className="tabular-nums">
                  {formatTimeOfDay(
                    timeToMinutes(task.scheduledStart),
                    timeFormat,
                  )}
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

      <div className="absolute right-1.5 top-1.5 hidden items-center gap-0.5 group-hover:flex focus-within:flex">
        <button
          type="button"
          onClick={() => onOpen?.(task.id)}
          aria-label={`Modifier « ${task.title} »`}
          title="Modifier"
          className="grid size-6 place-items-center rounded-md bg-card text-muted-foreground/70 transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Pencil className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(task.id)}
          aria-label={`Supprimer « ${task.title} »`}
          title="Supprimer"
          className="grid size-6 place-items-center rounded-md bg-card text-muted-foreground/60 transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </article>
  );
}
