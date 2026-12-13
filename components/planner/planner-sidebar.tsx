"use client";

import { ChevronDown, Folder, List, PieChart, Plus } from "lucide-react";
import { useState } from "react";

import { BrandMark } from "@/components/brand";
import { cn } from "@/lib/utils";

import { FolderItem } from "./folder-item";
import { formatClock, formatDuration, toneStyles } from "./planner-data";
import type { Task, TaskList } from "./planner-types";
import { SidebarTaskRow } from "./sidebar-task-row";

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
  onRenameList,
  onSetListCollapsed,
  onSetListEmoji,
  onAddListTask,
  onMoveTaskToList,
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
  onRenameList: (id: string, name: string) => void;
  onSetListCollapsed: (id: string, collapsed: boolean) => void;
  onSetListEmoji: (id: string, emoji: string | null) => void;
  onAddListTask: (listId: string, title: string) => void;
  onMoveTaskToList: (taskId: string, listId: string) => void;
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
  const folderLists = lists.filter((list) => !list.isBrainDump);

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

  function openList(id: string) {
    setView("lists");
    const list = lists.find((item) => item.id === id);
    if (list?.collapsed) {
      onSetListCollapsed(id, false);
    }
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
                    dumpTasks.map((task) => (
                      <SidebarTaskRow
                        key={task.id}
                        task={task}
                        lists={lists}
                        currentListId={brainDumpId}
                        onToggle={onToggle}
                        onScheduleToToday={onScheduleToToday}
                        onDelete={onDelete}
                        onOpenTask={onOpenTask}
                        onMoveToList={onMoveTaskToList}
                      />
                    ))
                  )}
                </div>

                {folderLists.length > 0 && (
                  <section className="mt-6">
                    <h2 className="px-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/80">
                      Dossiers
                    </h2>
                    <div className="mt-1.5 flex flex-col gap-0.5">
                      {folderLists.map((list) => {
                        const count = tasks.filter(
                          (task) => task.listId === list.id && !task.completed,
                        ).length;
                        const tone = toneStyles[list.tone];

                        return (
                          <button
                            key={list.id}
                            type="button"
                            onClick={() => openList(list.id)}
                            className="flex items-center gap-2 rounded-lg px-1.5 py-1.5 text-left text-[13px] text-foreground/90 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                          </button>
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

            {folderLists.length === 0 ? (
              <div className="mx-0.5 rounded-xl border border-dashed border-border/70 px-3 py-5 text-center">
                <p className="text-[12px] text-muted-foreground">
                  Aucun dossier. Crée le premier ci-dessous.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                {folderLists.map((list) => (
                  <FolderItem
                    key={list.id}
                    list={list}
                    tasks={tasks}
                    lists={lists}
                    onToggleCollapsed={onSetListCollapsed}
                    onRename={onRenameList}
                    onSetEmoji={onSetListEmoji}
                    onDelete={onDeleteList}
                    onAddTask={onAddListTask}
                    onMoveTaskToList={onMoveTaskToList}
                    onToggleTask={onToggle}
                    onScheduleToToday={onScheduleToToday}
                    onDeleteTask={onDelete}
                    onOpenTask={onOpenTask}
                  />
                ))}
              </div>
            )}

            <form onSubmit={submitList} className="mt-2">
              <div className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/60 focus-within:bg-muted/60">
                <button
                  type="submit"
                  aria-label="Créer le dossier"
                  title="Créer le dossier"
                  className="grid size-5 shrink-0 place-items-center rounded-full border border-dashed border-muted-foreground/40 text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Plus className="size-3" />
                </button>
                <input
                  value={listDraft}
                  onChange={(event) => setListDraft(event.target.value)}
                  placeholder="Nouveau dossier"
                  aria-label="Créer un dossier"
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
