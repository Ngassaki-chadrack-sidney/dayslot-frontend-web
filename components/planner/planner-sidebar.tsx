"use client";

import {
  CalendarPlus,
  ChevronDown,
  Folder,
  List,
  PieChart,
  Plus,
  X,
} from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

import { formatClock, toneStyles } from "./planner-data";
import type { Task, TaskList } from "./planner-types";
import { TaskCheckbox } from "./task-checkbox";

const railItems = [
  { icon: List, label: "Tâches", active: true },
  { icon: PieChart, label: "Répartition", active: false },
  { icon: Folder, label: "Dossiers", active: false },
];

export function PlannerSidebar({
  userName,
  tasks,
  lists,
  brainDumpId,
  onAddTask,
  onScheduleToToday,
  onToggle,
  onDelete,
  className,
}: {
  userName: string;
  tasks: Task[];
  lists: TaskList[];
  brainDumpId?: string;
  onAddTask: (title: string) => void;
  onScheduleToToday: (id: string) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  className?: string;
}) {
  const [draft, setDraft] = useState("");

  const dumpTasks = tasks.filter(
    (task) =>
      task.listId === brainDumpId && !task.completed && !task.scheduledDate,
  );
  const dumpMinutes = dumpTasks.reduce(
    (sum, task) => sum + (task.estimatedMinutes ?? 0),
    0,
  );
  const otherLists = lists.filter((list) => !list.isBrainDump);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = draft.trim();
    if (!title) {
      return;
    }

    onAddTask(title);
    setDraft("");
  }

  return (
    <aside
      className={cn(
        "flex h-full min-h-0 flex-col border-r planner-line",
        className,
      )}
      aria-label={`Brain dump de ${userName}`}
    >
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 px-3">
        <div className="flex items-center gap-2.5">
          <span className="pl-1 text-[22px] font-bold lowercase tracking-tight text-foreground">
            dayslot
          </span>
          <div className="flex items-center gap-0.5">
            {railItems.map((item) => (
              <button
                key={item.label}
                type="button"
                aria-label={item.label}
                className={cn(
                  "grid size-7 place-items-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  item.active
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground/70 hover:bg-muted hover:text-foreground",
                )}
              >
                <item.icon className="size-3.5" />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="planner-scroll min-h-0 flex-1 overflow-y-auto px-2.5 pb-4">
        <div className="flex items-center justify-between px-1.5 pb-2 pt-1">
          <button
            type="button"
            className="flex items-center gap-1.5 rounded-md text-[13px] font-semibold text-foreground transition-colors hover:text-foreground/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="text-[13px] leading-none">🧠</span>
            Brain Dump
            <ChevronDown className="size-3.5 text-muted-foreground" />
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/60 focus-within:bg-muted/60">
            <span className="grid size-5 shrink-0 place-items-center rounded-full border border-dashed border-muted-foreground/40 text-muted-foreground">
              <Plus className="size-3" />
            </span>
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Add a task"
              aria-label="Add a task"
              className="h-6 min-w-0 flex-1 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground/70"
            />
            <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
              {formatClock(dumpMinutes)}
            </span>
          </div>
        </form>

        <div className="mt-1 flex flex-col gap-1.5">
          {dumpTasks.length === 0 ? (
            <div className="mx-0.5 mt-1 rounded-xl border border-dashed border-border/70 px-3 py-5 text-center">
              <p className="text-[12px] text-muted-foreground">
                Ta tête est vide. Profite.
              </p>
            </div>
          ) : (
            dumpTasks.map((task) => {
              const tone = toneStyles[task.label?.tone ?? "gray"];

              return (
                <article
                  key={task.id}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData("text/plain", task.id);
                    event.dataTransfer.effectAllowed = "move";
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

                      {task.label && (
                        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span
                            className={cn(
                              "size-1.5 rounded-full",
                              tone.dot,
                            )}
                          />
                          {task.label.name}
                        </div>
                      )}
                    </div>
                  </div>

                  {task.estimatedMinutes ? (
                    <span className="absolute right-2 top-2 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground group-hover:hidden">
                      {formatClock(task.estimatedMinutes)}
                    </span>
                  ) : null}

                  <div className="absolute right-1.5 top-1.5 hidden items-center gap-0.5 group-hover:flex">
                    <button
                      type="button"
                      onClick={() => onScheduleToToday(task.id)}
                      aria-label={`Planifier « ${task.title} » aujourd'hui`}
                      title="Planifier aujourd'hui"
                      className="grid size-6 place-items-center rounded-md bg-card text-muted-foreground/70 transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <CalendarPlus className="size-3.5" />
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
            })
          )}
        </div>

        {otherLists.length > 0 && (
          <section className="mt-6">
            <h2 className="px-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/80">
              Lists
            </h2>
            <div className="mt-1.5 flex flex-col gap-0.5">
              {otherLists.map((list) => {
                const count = tasks.filter(
                  (task) => task.listId === list.id && !task.completed,
                ).length;
                const tone = toneStyles[list.tone];

                return (
                  <div
                    key={list.id}
                    className="flex items-center gap-2 rounded-lg px-1.5 py-1.5 text-[13px] text-foreground/90 transition-colors hover:bg-muted/60"
                  >
                    {list.emoji ? (
                      <span className="w-3.5 text-center text-xs leading-none">
                        {list.emoji}
                      </span>
                    ) : (
                      <span className={cn("size-2 rounded-full", tone.dot)} />
                    )}
                    <span className="min-w-0 flex-1 truncate">{list.name}</span>
                    <span className="text-[11px] tabular-nums text-muted-foreground">
                      {count > 0 ? count : ""}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </aside>
  );
}
