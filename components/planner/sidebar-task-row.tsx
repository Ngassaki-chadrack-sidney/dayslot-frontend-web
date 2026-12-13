"use client";

import { CalendarPlus, FolderInput, X } from "lucide-react";

import { cn } from "@/lib/utils";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { formatClock, toneStyles } from "./planner-data";
import type { Task, TaskList } from "./planner-types";
import { TaskCheckbox } from "./task-checkbox";

export function SidebarTaskRow({
  task,
  lists,
  currentListId,
  onToggle,
  onScheduleToToday,
  onDelete,
  onOpenTask,
  onMoveToList,
}: {
  task: Task;
  lists: TaskList[];
  currentListId?: string;
  onToggle: (id: string) => void;
  onScheduleToToday: (id: string) => void;
  onDelete: (id: string) => void;
  onOpenTask: (id: string) => void;
  onMoveToList?: (id: string, listId: string) => void;
}) {
  const tone = toneStyles[task.label?.tone ?? "gray"];
  const targets = lists.filter((list) => list.id !== currentListId);

  return (
    <article
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", task.id);
        event.dataTransfer.effectAllowed = "move";
      }}
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("button")) {
          return;
        }
        onOpenTask(task.id);
      }}
      className="group relative cursor-grab rounded-xl border border-border/70 bg-card px-2.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-[border-color,box-shadow] hover:border-border hover:shadow-sm active:cursor-grabbing"
    >
      <div className="flex items-start gap-2.5">
        <TaskCheckbox
          checked={task.completed}
          onToggle={() => onToggle(task.id)}
          label={`Terminer « ${task.title} »`}
          className="mt-0.5"
        />

        <div className="min-w-0 flex-1">
          <p className="pr-12 text-[13px] leading-snug text-foreground">
            {task.title}
          </p>

          {task.notes ? (
            <p className="mt-1 line-clamp-2 whitespace-pre-wrap break-words pr-12 text-[11px] leading-snug text-muted-foreground">
              {task.notes}
            </p>
          ) : null}

          {task.label && (
            <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className={cn("size-1.5 rounded-full", tone.dot)} />
              {task.label.name}
            </div>
          )}
        </div>
      </div>

      {task.estimatedMinutes ? (
        <span className="absolute right-2 top-2 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground [@media(hover:hover)]:group-hover:hidden">
          {formatClock(task.estimatedMinutes)}
        </span>
      ) : null}

      <div className="absolute right-1.5 top-1.5 hidden items-center gap-0.5 [@media(hover:hover)]:group-hover:flex [@media(hover:none)]:static [@media(hover:none)]:mt-1.5 [@media(hover:none)]:flex [@media(hover:none)]:justify-end [@media(hover:none)]:gap-2">
        {onMoveToList && targets.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Déplacer « ${task.title} » vers un dossier`}
                title="Déplacer vers un dossier"
                className="grid size-6 place-items-center rounded-md bg-card text-muted-foreground/70 transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:none)]:size-8"
              >
                <FolderInput className="size-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel>Déplacer vers</DropdownMenuLabel>
              {targets.map((list) => (
                <DropdownMenuItem
                  key={list.id}
                  onSelect={() => onMoveToList(task.id, list.id)}
                  className="gap-2"
                >
                  {list.emoji ? (
                    <span className="w-4 text-center text-xs leading-none">
                      {list.emoji}
                    </span>
                  ) : (
                    <span
                      className={cn(
                        "size-2 rounded-full",
                        toneStyles[list.tone].dot,
                      )}
                    />
                  )}
                  <span className="truncate">{list.name}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}

        <button
          type="button"
          onClick={() => onScheduleToToday(task.id)}
          aria-label={`Planifier « ${task.title} » aujourd'hui`}
          title="Planifier aujourd'hui"
          className="grid size-6 place-items-center rounded-md bg-card text-muted-foreground/70 transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:none)]:size-8"
        >
          <CalendarPlus className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(task.id)}
          aria-label={`Supprimer « ${task.title} »`}
          title="Supprimer"
          className="grid size-6 place-items-center rounded-md bg-card text-muted-foreground/60 transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:none)]:size-8"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </article>
  );
}
