"use client";

import { CalendarPlus, Inbox, ListTodo, Plus, Sparkles, X } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

import { toneStyles } from "./planner-data";
import type { Task, TaskList } from "./planner-types";

export function PlannerSidebar({
  userName,
  tasks,
  lists,
  brainDumpId,
  onAddTask,
  onScheduleToToday,
  onDelete,
  className,
}: {
  userName: string;
  tasks: Task[];
  lists: TaskList[];
  brainDumpId?: string;
  onAddTask: (title: string) => void;
  onScheduleToToday: (id: string) => void;
  onDelete: (id: string) => void;
  className?: string;
}) {
  const [draft, setDraft] = useState("");

  const dumpTasks = tasks.filter(
    (task) =>
      task.listId === brainDumpId && !task.completed && !task.scheduledDate,
  );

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
        "flex h-full min-h-0 flex-col border-r border-border/60 bg-background/50",
        className,
      )}
    >
      <div className="shrink-0 px-4 pb-3 pt-4">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Bonjour
        </p>
        <p className="truncate text-lg font-semibold tracking-tight">
          {userName}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          On fait de la place dans ta tête ?
        </p>
      </div>

      <div className="planner-scroll min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        <section>
          <div className="flex items-center justify-between px-1.5">
            <div className="flex items-center gap-1.5">
              <Inbox className="size-3.5 text-muted-foreground" />
              <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Brain dump
              </h2>
            </div>
            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground">
              {dumpTasks.length}
            </span>
          </div>

          <form onSubmit={submit} className="mt-2 px-0.5">
            <div className="flex items-center gap-1.5 rounded-lg border border-input bg-background px-2 shadow-sm focus-within:ring-1 focus-within:ring-ring">
              <Plus className="size-3.5 shrink-0 text-muted-foreground" />
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Une idée en tête…"
                aria-label="Ajouter au Brain dump"
                className="h-8 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/60"
              />
            </div>
          </form>

          <div className="mt-2 flex flex-col gap-0.5">
            {dumpTasks.length === 0 ? (
              <div className="mx-0.5 rounded-lg border border-dashed border-border/70 px-3 py-4 text-center">
                <p className="text-xs text-muted-foreground">
                  Ta tête est vide. Profite.
                </p>
              </div>
            ) : (
              dumpTasks.map((task) => {
                const label = task.label ? toneStyles[task.label.tone] : null;

                return (
                  <article
                    key={task.id}
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.setData("text/plain", task.id);
                      event.dataTransfer.effectAllowed = "move";
                    }}
                    className="group flex cursor-grab items-start gap-2 rounded-lg border border-transparent px-1.5 py-1.5 transition-colors hover:border-border/70 hover:bg-card active:cursor-grabbing"
                  >
                    <button
                      type="button"
                      onClick={() => onScheduleToToday(task.id)}
                      aria-label={`Planifier « ${task.title} » aujourd'hui`}
                      title="Planifier aujourd'hui"
                      className="mt-0.5 grid size-5 shrink-0 place-items-center rounded text-muted-foreground/50 transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <CalendarPlus className="size-3.5" />
                    </button>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] leading-5 text-foreground/90">
                        {task.title}
                      </p>
                      {task.label && label && (
                        <div className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground">
                          <span
                            className={cn("size-1.5 rounded-full", label.dot)}
                          />
                          {task.label.name}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onDelete(task.id)}
                      aria-label={`Supprimer « ${task.title} »`}
                      className="grid size-5 shrink-0 place-items-center rounded text-muted-foreground/40 transition-[opacity,color,background-color] hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:text-muted-foreground/70"
                    >
                      <X className="size-3" />
                    </button>
                  </article>
                );
              })
            )}
          </div>

          {dumpTasks.length > 0 && (
            <p className="mt-1.5 flex items-center gap-1 px-1.5 text-[10px] text-muted-foreground/70">
              <span className="inline-block size-1 rounded-full bg-primary/60" />
              Glisse une tâche sur un jour pour la planifier.
            </p>
          )}
        </section>

        <section className="mt-6">
          <div className="flex items-center gap-1.5 px-1.5">
            <ListTodo className="size-3.5 text-muted-foreground" />
            <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
              Listes
            </h2>
          </div>

          <div className="mt-2 flex flex-col gap-0.5">
            {lists
              .filter((list) => !list.isBrainDump)
              .map((list) => {
                const count = tasks.filter(
                  (task) => task.listId === list.id && !task.completed,
                ).length;
                const tone = toneStyles[list.tone];

                return (
                  <div
                    key={list.id}
                    className="flex items-center gap-2 rounded-lg px-1.5 py-1.5 text-[13px]"
                  >
                    {list.emoji ? (
                      <span className="w-3.5 text-center text-xs leading-none">
                        {list.emoji}
                      </span>
                    ) : (
                      <span className={cn("size-1.5 rounded-full", tone.dot)} />
                    )}
                    <span className="min-w-0 flex-1 truncate">{list.name}</span>
                    <span className="text-[10px] tabular-nums text-muted-foreground">
                      {count > 0 ? count : "—"}
                    </span>
                  </div>
                );
              })}
          </div>
        </section>
      </div>

      <div className="shrink-0 border-t border-border/60 p-3">
        <div className="flex items-start gap-2 rounded-xl border border-primary/15 bg-primary/[0.06] p-3">
          <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
            <Sparkles className="size-3.5" />
          </span>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">
              Un jour à la fois.
            </span>{" "}
            Les tâches non terminées rouleront vers demain.
          </p>
        </div>
      </div>
    </aside>
  );
}
