"use client";

import { CalendarDays, ChevronLeft, ChevronRight, Clock3 } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

import {
  PIXELS_PER_HOUR,
  TIMEBOX_END,
  TIMEBOX_START,
  formatDuration,
  formatLongDate,
  minutesToTime,
  timeToMinutes,
  toneStyles,
} from "./planner-data";
import type { CalendarEvent, PlannerBlock, Task } from "./planner-types";

const totalHeight = (TIMEBOX_END - TIMEBOX_START) * PIXELS_PER_HOUR;
const hours = Array.from(
  { length: TIMEBOX_END - TIMEBOX_START + 1 },
  (_, index) => TIMEBOX_START + index,
);

export function Timebox({
  date,
  today,
  tasks,
  events,
  onPrev,
  onNext,
  onSchedule,
  onAutoSchedule,
  className,
}: {
  date: string;
  today: string;
  tasks: Task[];
  events: CalendarEvent[];
  onPrev: () => void;
  onNext: () => void;
  onSchedule: (id: string, date: string, start: string) => void;
  onAutoSchedule: (id: string, date: string) => void;
  className?: string;
}) {
  const [now, setNow] = useState<Date | null>(null);
  const [isOver, setIsOver] = useState(false);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const interval = window.setInterval(tick, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const dayTasks = tasks.filter((task) => task.scheduledDate === date);
  const scheduledTasks = dayTasks.filter(
    (task) => task.scheduledStart && !task.completed,
  );
  const unscheduled = dayTasks.filter(
    (task) => !task.scheduledStart && !task.completed,
  );
  const dayEvents = events.filter((event) => event.date === date);

  const blocks: PlannerBlock[] = [
    ...scheduledTasks.map((task) => ({
      kind: "task" as const,
      id: task.id,
      title: task.title,
      start: timeToMinutes(task.scheduledStart as string),
      duration: task.durationMinutes ?? task.estimatedMinutes ?? 30,
      tone: task.label?.tone ?? ("gray" as const),
      completed: task.completed,
    })),
    ...dayEvents.map((event) => ({
      kind: "event" as const,
      id: event.id,
      title: event.title,
      start: timeToMinutes(event.start),
      duration: Math.max(
        15,
        timeToMinutes(event.end) - timeToMinutes(event.start),
      ),
      calendar: event.calendar,
    })),
  ]
    .filter(
      (block) =>
        block.start < TIMEBOX_END * 60 &&
        block.start + block.duration > TIMEBOX_START * 60,
    )
    .sort((a, b) => a.start - b.start);

  const nowTop =
    now && date === today
      ? ((now.getHours() * 60 + now.getMinutes() - TIMEBOX_START * 60) / 60) *
        PIXELS_PER_HOUR
      : null;
  const showNow = nowTop !== null && nowTop >= 0 && nowTop <= totalHeight;

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsOver(false);
    const id = event.dataTransfer.getData("text/plain");
    if (!id) {
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const offset = event.clientY - rect.top;
    const snapped = Math.round(((offset / PIXELS_PER_HOUR) * 60) / 15) * 15;
    const minutes = Math.min(
      Math.max(TIMEBOX_START * 60 + snapped, TIMEBOX_START * 60),
      TIMEBOX_END * 60 - 15,
    );
    onSchedule(id, date, minutesToTime(minutes));
  }

  return (
    <aside
      className={cn(
        "flex h-full min-h-0 flex-col border-l border-border/60 bg-background/50",
        className,
      )}
    >
      <header className="shrink-0 border-b border-border/60 px-4 py-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              <CalendarDays className="size-3.5" />
              Agenda
            </div>
            <p className="mt-0.5 truncate text-sm font-semibold tracking-tight">
              {formatLongDate(date)}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {dayEvents.length} événement{dayEvents.length > 1 ? "s" : ""} ·{" "}
              {scheduledTasks.length} tâche
              {scheduledTasks.length > 1 ? "s" : ""} planifiée
              {scheduledTasks.length > 1 ? "s" : ""}
            </p>
          </div>

          <div className="flex shrink-0 items-center rounded-lg border border-border/70 bg-card">
            <button
              type="button"
              onClick={onPrev}
              aria-label="Jour précédent"
              className="grid size-7 place-items-center rounded-l-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <ChevronLeft className="size-3.5" />
            </button>
            <span className="h-4 w-px bg-border/70" />
            <button
              type="button"
              onClick={onNext}
              aria-label="Jour suivant"
              className="grid size-7 place-items-center rounded-r-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>
      </header>

      <div className="planner-scroll min-h-0 flex-1 overflow-y-auto pt-3">
        <div
          onDragOver={(event) => {
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
            setIsOver(true);
          }}
          onDragLeave={(event) => {
            if (
              !event.currentTarget.contains(event.relatedTarget as Node | null)
            ) {
              setIsOver(false);
            }
          }}
          onDrop={handleDrop}
          className="relative"
          style={{ height: totalHeight + 20 }}
        >
          {hours.map((hour) => {
            const top = (hour - TIMEBOX_START) * PIXELS_PER_HOUR;
            return (
              <div key={hour} className="absolute inset-x-0" style={{ top }}>
                <span className="absolute -top-2 left-0 w-10 text-right text-[10px] font-medium tabular-nums text-muted-foreground/70">
                  {String(hour).padStart(2, "0")}:00
                </span>
                <span className="absolute left-12 right-2 h-px bg-border/40" />
              </div>
            );
          })}

          <div
            className={cn(
              "absolute inset-y-0 left-12 right-2 rounded-lg transition-colors",
              isOver && "bg-primary/[0.045] ring-1 ring-primary/30",
            )}
          >
            {blocks.map((block) => {
              const start = Math.max(block.start, TIMEBOX_START * 60);
              const end = Math.min(
                block.start + block.duration,
                TIMEBOX_END * 60,
              );
              const top = ((start - TIMEBOX_START * 60) / 60) * PIXELS_PER_HOUR;
              const height = Math.max(
                12,
                ((end - start) / 60) * PIXELS_PER_HOUR,
              );
              const showDetails = height >= 38;

              if (block.kind === "event") {
                return (
                  <div
                    key={block.id}
                    className="absolute inset-x-0 overflow-hidden rounded-lg border border-border/70 bg-muted/35 px-2 py-1"
                    style={{
                      top,
                      height,
                      backgroundImage:
                        "repeating-linear-gradient(135deg, rgba(100,116,139,0.16) 0, rgba(100,116,139,0.16) 1px, transparent 1px, transparent 7px)",
                    }}
                  >
                    <p className="truncate text-[10px] font-medium leading-tight text-foreground/80">
                      {block.title}
                    </p>
                    {showDetails && (
                      <p className="truncate text-[9px] leading-tight text-muted-foreground">
                        {block.calendar}
                      </p>
                    )}
                  </div>
                );
              }

              const tone = toneStyles[block.tone];

              return (
                <div
                  key={block.id}
                  className={cn(
                    "absolute inset-x-0 overflow-hidden rounded-lg border px-2 py-1",
                    tone.soft,
                    tone.border,
                    block.completed && "opacity-55",
                  )}
                  style={{ top, height }}
                >
                  <p
                    className={cn(
                      "truncate text-[10px] font-semibold leading-tight",
                      tone.text,
                      block.completed && "line-through",
                    )}
                  >
                    {block.title}
                  </p>
                  {showDetails && (
                    <p className="mt-0.5 flex items-center gap-1 text-[9px] leading-tight text-muted-foreground">
                      <Clock3 className="size-2.5" />
                      {minutesToTime(block.start)} ·{" "}
                      {formatDuration(block.duration)}
                    </p>
                  )}
                </div>
              );
            })}

            {showNow && nowTop !== null && (
              <div
                className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
                style={{ top: nowTop }}
                aria-hidden="true"
              >
                <span className="-ml-1 size-2 rounded-full bg-primary ring-4 ring-primary/15" />
                <span className="h-px flex-1 bg-primary/60" />
              </div>
            )}

            {blocks.length === 0 && !isOver && (
              <div className="absolute inset-x-3 top-10 rounded-xl border border-dashed border-border/70 bg-background/40 px-4 py-5 text-center">
                <p className="text-xs font-medium">Rien de planifié.</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Glisse une tâche ici pour lui donner un créneau.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="shrink-0 border-t border-border/60 p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold">À placer</span>
          <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground">
            {unscheduled.length}
          </span>
        </div>

        {unscheduled.length === 0 ? (
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            Tout est à sa place. Respire.
          </p>
        ) : (
          <div className="planner-scroll mt-2 flex max-h-32 flex-col gap-1 overflow-y-auto pr-0.5">
            {unscheduled.map((task) => {
              const tone = toneStyles[task.label?.tone ?? "gray"];
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => onAutoSchedule(task.id, date)}
                  title="Placer au prochain créneau libre"
                  className="group flex items-center gap-2 rounded-lg border border-border/60 bg-card px-2 py-1.5 text-left text-[12px] transition-colors hover:border-primary/30 hover:bg-primary/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span
                    className={cn("size-1.5 shrink-0 rounded-full", tone.dot)}
                  />
                  <span className="min-w-0 flex-1 truncate">{task.title}</span>
                  {task.estimatedMinutes && (
                    <span className="text-[10px] tabular-nums text-muted-foreground">
                      {formatDuration(task.estimatedMinutes)}
                    </span>
                  )}
                  <span className="shrink-0 rounded bg-primary/10 px-1.5 py-0.5 text-[9px] font-semibold text-primary opacity-70 transition-opacity group-hover:opacity-100">
                    Placer
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
