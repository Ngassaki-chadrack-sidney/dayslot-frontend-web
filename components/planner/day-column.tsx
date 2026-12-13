"use client";

import { Plus, Sparkles } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

import {
  DAILY_CAPACITY_MINUTES,
  dayNumber,
  folderForTask,
  formatDuration,
  monthShort,
  weekdayShort,
  type TimeFormat,
} from "./planner-data";
import type { CalendarEvent, Task, TaskList } from "./planner-types";
import { TaskCard } from "./task-card";

export function DayColumn({
  date,
  today,
  tasks,
  lists = [],
  events = [],
  selected,
  onSelect,
  onToggle,
  onDelete,
  onDropTask,
  onAddTask,
  onOpenTask,
  timeFormat,
  className,
}: {
  date: string;
  today: string;
  tasks: Task[];
  lists?: TaskList[];
  events?: CalendarEvent[];
  timeFormat: TimeFormat;
  selected: boolean;
  onSelect: (date: string) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onDropTask: (id: string, date: string) => void;
  onAddTask: (date: string, title: string) => void;
  onOpenTask?: (id: string) => void;
  className?: string;
}) {
  const [draft, setDraft] = useState("");
  const [isOver, setIsOver] = useState(false);

  const isToday = date === today;
  const dayEvents = events.filter(
    (event) => event.allDay && event.date === date,
  );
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
  const overCapacity = totalMinutes > DAILY_CAPACITY_MINUTES;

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
        "relative flex h-full min-h-0 flex-col border-r planner-line bg-transparent transition-colors",
        selected && "bg-[hsl(var(--today)/0.025)]",
        isOver && "bg-primary/[0.05]",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(date)}
        aria-pressed={selected}
        className="flex shrink-0 items-center gap-2 px-4 pb-2 pt-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <h3 className="truncate text-[15px] font-semibold tracking-tight text-foreground">
          {weekdayShort(date)} {dayNumber(date)}{" "}
          <span className="font-medium text-muted-foreground">
            {monthShort(date)}
          </span>
        </h3>
        {isToday && (
          <span className="shrink-0 rounded-md bg-[hsl(var(--today)/0.12)] px-1.5 py-0.5 text-[10px] font-semibold text-[hsl(var(--today))]">
            Aujourd&apos;hui
          </span>
        )}
      </button>

      {dayEvents.length > 0 && (
        <div className="flex shrink-0 flex-col gap-1 px-3 pb-2">
          {dayEvents.map((event) => (
            <div
              key={event.id}
              className="flex items-center gap-1.5 rounded-md border border-border/60 bg-muted/40 px-2 py-1 text-[11px]"
              style={
                event.color
                  ? { borderLeftColor: event.color, borderLeftWidth: 3 }
                  : undefined
              }
              title={`${event.title} · ${event.calendar}`}
            >
              <span
                className={cn(
                  "size-1.5 shrink-0 rounded-full bg-muted-foreground/60",
                )}
                style={
                  event.color ? { backgroundColor: event.color } : undefined
                }
              />
              <span className="truncate font-medium text-foreground/80">
                {event.title}
              </span>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={submitDraft} className="shrink-0 px-3 pb-2">
        <div className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/60 focus-within:bg-muted/60">
          <button
            type="submit"
            aria-label="Ajouter la tâche"
            title="Ajouter"
            className="grid size-5 shrink-0 place-items-center rounded-full border border-dashed border-muted-foreground/40 text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus className="size-3" />
          </button>
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Ajouter une tâche"
            aria-label={`Ajouter une tâche le ${date}`}
            className="h-6 min-w-0 flex-1 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground/70"
          />
        </div>
      </form>

      <div className="h-px shrink-0 bg-border/60" />

      <div className="flex shrink-0 items-center gap-2 px-4 pt-2">
        <div
          className="h-1 flex-1 overflow-hidden rounded-full bg-muted"
          aria-hidden="true"
        >
          <div
            className={cn(
              "h-full rounded-full",
              overCapacity ? "bg-destructive/80" : "bg-primary/70",
            )}
            style={{ width: `${capacity}%` }}
          />
        </div>
        <span
          className={cn(
            "shrink-0 text-[11px] font-medium tabular-nums",
            overCapacity ? "text-destructive" : "text-muted-foreground",
          )}
          title="Temps estimé restant sur ta capacité du jour"
        >
          {formatDuration(totalMinutes)} /{" "}
          {formatDuration(DAILY_CAPACITY_MINUTES)}
        </span>
      </div>

      <div className="planner-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 py-3">
        {tasks.length === 0 ? (
          <div className="mt-1 flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/70 px-4 py-8 text-center">
            <span className="grid size-8 place-items-center rounded-full bg-primary/10 text-primary">
              <Sparkles className="size-4" />
            </span>
            <p className="text-[12px] text-muted-foreground">
              Rien de prévu. Dépose une tâche ici.
            </p>
          </div>
        ) : (
          <>
            {sorted.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                folder={folderForTask(task, lists)}
                onToggle={onToggle}
                onDelete={onDelete}
                onOpen={onOpenTask}
                timeFormat={timeFormat}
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
                folder={folderForTask(task, lists)}
                onToggle={onToggle}
                onDelete={onDelete}
                onOpen={onOpenTask}
                timeFormat={timeFormat}
              />
            ))}
          </>
        )}
      </div>
    </section>
  );
}
