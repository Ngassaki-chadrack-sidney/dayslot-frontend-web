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

import { BrandMark } from "@/components/brand";
import { cn } from "@/lib/utils";

import { formatClock, formatDuration, toneStyles } from "./planner-data";
import type { Task, TaskList } from "./planner-types";
import { TaskCheckbox } from "./task-checkbox";

type RailView = "tasks" | "breakdown" | "lists";

const railItems: { key: RailView; icon: typeof List; label: string }[] = [
  { key: "tasks", icon: List, label: "Tâches" },
  { key: "breakdown", icon: PieChart, label: "Répartition" },
  { key: "lists", icon: Folder, label: "Dossiers" },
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
  onOpenTask,
  onCreateList,
  onDeleteList,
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
  onOpenTask: (id: string) => void;
  onCreateList: (name: string) => void;
  onDeleteList: (id: string) => void;
  className?: string;
}) {
  const [view, setView] = useState<RailView>("tasks");
  const [collapsed, setCollapsed] = useState(false);
  const [draft, setDraft] = useState("");
  const [listDraft, setListDraft] = useState("");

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

  function submitList(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = listDraft.trim();
    if (!name) {
      return;
    }
    onCreateList(name);
    setListDraft("");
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
          <BrandMark className="size-7 rounded-lg" />
          <span className="pl-1 text-[22px] font-bold lowercase tracking-tight text-foreground">
            dayslot
          </span>
          <div className="flex items-center gap-0.5">
            {railItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setView(item.key)}
                aria-label={item.label}
                aria-pressed={view === item.key}
                title={item.label}
                className={cn(
                  "grid size-7 place-items-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  view === item.key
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
        {view === "tasks" && (
          <>
            <div className="flex items-center justify-between px-1.5 pb-2 pt-1">
              <button
                type="button"
                onClick={() => setCollapsed((value) => !value)}
                aria-expanded={!collapsed}
                className="flex items-center gap-1.5 rounded-md text-[13px] font-semibold text-foreground transition-colors hover:text-foreground/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="text-[13px] leading-none">🧠</span>
                Brain Dump
                <ChevronDown
                  className={cn(
                    "size-3.5 text-muted-foreground transition-transform",
                    collapsed && "-rotate-90",
                  )}
                />
              </button>
            </div>

            {!collapsed && (
              <>
                <form onSubmit={submit}>
                  <div className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/60 focus-within:bg-muted/60">
                    <button
                      type="submit"
                      aria-label="Ajouter la tâche au Brain dump"
                      title="Ajouter"
                      className="grid size-5 shrink-0 place-items-center rounded-full border border-dashed border-muted-foreground/40 text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Plus className="size-3" />
                    </button>
                    <input
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      placeholder="Ajouter une tâche"
                      aria-label="Ajouter une tâche au Brain dump"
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
                          onClick={(event) => {
                            if (
                              (event.target as HTMLElement).closest("button")
                            ) {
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
                                <p className="mt-1 line-clamp-2 whitespace-pre-line break-words pr-12 text-[11px] leading-snug text-muted-foreground">
                                  {task.notes}
                                </p>
                              ) : null}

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
                            <span className="absolute right-2 top-2 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground [@media(hover:hover)]:group-hover:hidden">
                              {formatClock(task.estimatedMinutes)}
                            </span>
                          ) : null}

                          {/* Au survol à la souris ; toujours visibles au tactile. */}
                          <div className="absolute right-1.5 top-1.5 hidden items-center gap-0.5 [@media(hover:hover)]:group-hover:flex [@media(hover:none)]:static [@media(hover:none)]:mt-1.5 [@media(hover:none)]:flex [@media(hover:none)]:justify-end [@media(hover:none)]:gap-2">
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
                    })
                  )}
                </div>

                {otherLists.length > 0 && (
                  <section className="mt-6">
                    <h2 className="px-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/80">
                      Listes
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
                              <span
                                className={cn("size-2 rounded-full", tone.dot)}
                              />
                            )}
                            <span className="min-w-0 flex-1 truncate">
                              {list.name}
                            </span>
                            <span className="text-[11px] tabular-nums text-muted-foreground">
                              {count > 0 ? count : ""}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </>
            )}
          </>
        )}

        {view === "breakdown" && <Breakdown tasks={tasks} />}

        {view === "lists" && (
          <section className="flex flex-col gap-2 pt-1">
            <h2 className="px-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/80">
              Dossiers
            </h2>

            <div className="flex flex-col gap-1">
              {lists.map((list) => {
                const count = tasks.filter(
                  (task) => task.listId === list.id && !task.completed,
                ).length;
                const tone = toneStyles[list.tone];

                return (
                  <div
                    key={list.id}
                    className="group flex items-center gap-2 rounded-lg px-1.5 py-1.5 text-[13px] text-foreground/90 transition-colors hover:bg-muted/60"
                  >
                    {list.emoji ? (
                      <span className="w-3.5 text-center text-xs leading-none">
                        {list.emoji}
                      </span>
                    ) : (
                      <span className={cn("size-2 rounded-full", tone.dot)} />
                    )}
                    <span className="min-w-0 flex-1 truncate">
                      {list.name}
                      {list.isBrainDump ? (
                        <span className="ml-1.5 text-[10px] text-muted-foreground">
                          🧠
                        </span>
                      ) : null}
                    </span>
                    <span className="text-[11px] tabular-nums text-muted-foreground">
                      {count > 0 ? count : ""}
                    </span>
                    {!list.isBrainDump ? (
                      <button
                        type="button"
                        onClick={() => onDeleteList(list.id)}
                        aria-label={`Supprimer la liste ${list.name}`}
                        className="hidden size-5 place-items-center rounded text-muted-foreground/60 transition-colors hover:bg-destructive/10 hover:text-destructive group-hover:grid focus-visible:grid focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <X className="size-3" />
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <form onSubmit={submitList} className="mt-2">
              <div className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/60 focus-within:bg-muted/60">
                <button
                  type="submit"
                  aria-label="Créer la liste"
                  title="Créer la liste"
                  className="grid size-5 shrink-0 place-items-center rounded-full border border-dashed border-muted-foreground/40 text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Plus className="size-3" />
                </button>
                <input
                  value={listDraft}
                  onChange={(event) => setListDraft(event.target.value)}
                  placeholder="Nouvelle liste"
                  aria-label="Créer une liste"
                  className="h-6 min-w-0 flex-1 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground/70"
                />
              </div>
            </form>
          </section>
        )}
      </div>
    </aside>
  );
}

function Breakdown({ tasks }: { tasks: Task[] }) {
  const openTasks = tasks.filter((task) => !task.completed);
  const groups = new Map<
    string,
    {
      name: string;
      tone: keyof typeof toneStyles;
      minutes: number;
      count: number;
    }
  >();

  for (const task of openTasks) {
    const key = task.label?.name ?? "Sans label";
    const current = groups.get(key) ?? {
      name: key,
      tone: task.label?.tone ?? ("gray" as const),
      minutes: 0,
      count: 0,
    };
    current.minutes += task.estimatedMinutes ?? 0;
    current.count += 1;
    groups.set(key, current);
  }

  const rows = [...groups.values()].sort((a, b) => b.minutes - a.minutes);
  const max = Math.max(1, ...rows.map((row) => row.minutes));
  const total = rows.reduce((sum, row) => sum + row.minutes, 0);

  return (
    <section className="flex flex-col gap-3 pt-1">
      <div className="flex items-baseline justify-between px-1.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/80">
          Répartition
        </h2>
        <span className="text-[11px] tabular-nums text-muted-foreground">
          {formatDuration(total)}
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="mx-0.5 rounded-xl border border-dashed border-border/70 px-3 py-5 text-center">
          <p className="text-[12px] text-muted-foreground">
            Rien à répartir pour l&apos;instant.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5 px-1.5">
          {rows.map((row) => {
            const tone = toneStyles[row.tone];
            return (
              <div key={row.name} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className={cn("size-1.5 rounded-full", tone.dot)} />
                    <span className="truncate">{row.name}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {row.minutes > 0 ? formatDuration(row.minutes) : "—"}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn("h-full rounded-full", tone.dot)}
                    style={{
                      width: `${Math.max(4, (row.minutes / max) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
