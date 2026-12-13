"use client";

import { ChevronLeft, ChevronRight, Clock3 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { FocusTimer } from "./focus-timer";
import {
  PIXELS_PER_HOUR,
  TIMEBOX_START,
  dayNumber,
  folderForTask,
  formatClockRange,
  formatDuration,
  formatHourLabel,
  minutesToTime,
  timeToMinutes,
  toDateKey,
  toneStyles,
  weekdayShort,
  type TimeFormat,
} from "./planner-data";
import type {
  CalendarEvent,
  PlannerBlock,
  Task,
  TaskList,
} from "./planner-types";
import { MIN_BLOCK_MINUTES, layoutColumns } from "./timeline";

const DAY_MINUTES = 24 * 60;
const totalHeight = 24 * PIXELS_PER_HOUR;
const hours = Array.from({ length: 25 }, (_, index) => index);

const TIMELINE_TOP_OFFSET = 8;

function toPixels(minutes: number) {
  return (minutes / 60) * PIXELS_PER_HOUR;
}

export function Timebox({
  date,
  today,
  tasks,
  events,
  lists = [],
  timeFormat,
  onPrev,
  onNext,
  onToday,
  onSchedule,
  onAutoSchedule,
  onOpenTask,
  className,
}: {
  date: string;
  today: string;
  tasks: Task[];
  events: CalendarEvent[];
  lists?: TaskList[];
  timeFormat: TimeFormat;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onSchedule: (id: string, date: string, start: string) => void;
  onAutoSchedule: (id: string, date: string) => void;
  onOpenTask?: (id: string) => void;
  className?: string;
}) {
  const [now, setNow] = useState<Date | null>(null);
  const [isOver, setIsOver] = useState(false);
  const blockDragRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const interval = window.setInterval(tick, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const dayTasks = tasks.filter((task) => task.scheduledDate === date);
  const taskMap = new Map(dayTasks.map((task) => [task.id, task]));
  const scheduledTasks = dayTasks.filter(
    (task) => task.scheduledStart && !task.completed,
  );
  const unscheduled = dayTasks.filter(
    (task) => !task.scheduledStart && !task.completed,
  );
  const dayEvents = events.filter((event) => event.date === date);
  const allDayEvents = dayEvents.filter((event) => event.allDay);
  const timedEvents = dayEvents.filter((event) => !event.allDay);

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
    ...timedEvents.map((event) => ({
      kind: "event" as const,
      id: event.id,
      title: event.title,
      start: timeToMinutes(event.start),
      duration: Math.max(
        MIN_BLOCK_MINUTES,
        timeToMinutes(event.end) - timeToMinutes(event.start),
      ),
      calendar: event.calendar,
      color: event.color,
    })),
  ].sort((a, b) => a.start - b.start || b.duration - a.duration);

  // Les autres jours s'ouvrent à 8h, ou plus tôt si un bloc commence avant.
  // Aujourd'hui s'ouvre autour de l'heure courante (`null`).
  const dayStart =
    date === today
      ? null
      : Math.min(TIMEBOX_START * 60, blocks[0]?.start ?? TIMEBOX_START * 60);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;

    const place = () => {
      // Panneau encore masqué (petit écran) : on attend qu'il soit affiché.
      if (node.clientHeight === 0) return false;
      const clock = new Date();
      const anchor =
        dayStart ??
        (date === toDateKey(clock)
          ? clock.getHours() * 60 + clock.getMinutes() - 60
          : TIMEBOX_START * 60);
      node.scrollTop = toPixels(Math.max(0, anchor));
      return true;
    };

    if (place()) return;
    const observer = new ResizeObserver(() => {
      if (place()) observer.disconnect();
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [date, dayStart]);

  const nowTop =
    now && date === today
      ? toPixels(now.getHours() * 60 + now.getMinutes())
      : null;

  const isEmpty =
    blocks.length === 0 &&
    unscheduled.length === 0 &&
    allDayEvents.length === 0;

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsOver(false);
    const id = event.dataTransfer.getData("text/plain");
    if (!id) {
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const offset = event.clientY - rect.top - TIMELINE_TOP_OFFSET;
    const snapped = Math.round(((offset / PIXELS_PER_HOUR) * 60) / 15) * 15;
    const minutes = Math.min(Math.max(snapped, 0), DAY_MINUTES - 15);
    onSchedule(id, date, minutesToTime(minutes));
  }

  return (
    <aside
      className={cn(
        "flex h-full min-h-0 flex-col border-l planner-line",
        className,
      )}
    >
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b planner-line px-3">
        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
          <Clock3 className="size-4 text-muted-foreground" />
          Timebox
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Jour précédent"
            className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={onToday}
            className="flex h-7 items-center gap-1 rounded-md border border-border/80 bg-card px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Aujourd&apos;hui
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Jour suivant"
            className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </header>

      <div className="flex shrink-0 items-center justify-center gap-1.5 py-2">
        <span className="text-[12px] font-medium text-muted-foreground">
          {weekdayShort(date)}
        </span>
        <span
          className={cn(
            "grid size-5 place-items-center rounded-full text-[11px] font-semibold",
            date === today
              ? "bg-[hsl(var(--today))] text-white"
              : "bg-muted text-foreground",
          )}
        >
          {dayNumber(date)}
        </span>
      </div>

      <div className="flex shrink-0 items-start gap-2 border-y planner-line px-2 py-2">
        <span className="w-11 shrink-0 pt-1 text-right text-[9px] font-medium leading-tight text-muted-foreground/80">
          Toute la
          <br />
          journée
        </span>
        <div className="flex min-w-0 flex-1 flex-wrap gap-1">
          {allDayEvents.map((event) => (
            <div
              key={event.id}
              className="flex max-w-full items-center gap-1 rounded-md border border-border/60 bg-muted/40 px-1.5 py-1 text-[10px] font-medium"
              style={
                event.color
                  ? { borderLeftColor: event.color, borderLeftWidth: 3 }
                  : undefined
              }
              title={`${event.title} · ${event.calendar}`}
            >
              <span
                className="size-1.5 shrink-0 rounded-full bg-muted-foreground/60"
                style={
                  event.color ? { backgroundColor: event.color } : undefined
                }
              />
              <span className="truncate text-foreground/80">{event.title}</span>
            </div>
          ))}
          {allDayEvents.length === 0 && unscheduled.length === 0 ? (
            <div className="h-6 w-full rounded-md bg-[hsl(var(--today)/0.06)]" />
          ) : (
            unscheduled.map((task) => {
              const tone = toneStyles[task.label?.tone ?? "gray"];
              const folder = folderForTask(task, lists);
              const visibleFolder =
                folder && !folder.isBrainDump ? folder : undefined;
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => onAutoSchedule(task.id, date)}
                  title={
                    visibleFolder
                      ? `Dossier ${visibleFolder.name} · placer au prochain créneau libre`
                      : "Placer au prochain créneau libre"
                  }
                  className={cn(
                    "flex max-w-full items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-medium transition-colors hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    tone.soft,
                    tone.text,
                  )}
                >
                  <span
                    className={cn("size-1.5 shrink-0 rounded-full", tone.dot)}
                  />
                  <span className="truncate">{task.title}</span>
                  {visibleFolder ? (
                    <span className="shrink-0 truncate opacity-70">
                      · {visibleFolder.name}
                    </span>
                  ) : null}
                  {task.estimatedMinutes ? (
                    <span className="shrink-0 opacity-70">
                      {formatDuration(task.estimatedMinutes)}
                    </span>
                  ) : null}
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={scrollRef}
          className="planner-scroll min-h-0 flex-1 overflow-y-auto"
        >
          <div
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              setIsOver(true);
            }}
            onDragLeave={(event) => {
              if (
                !event.currentTarget.contains(
                  event.relatedTarget as Node | null,
                )
              ) {
                setIsOver(false);
              }
            }}
            onDrop={handleDrop}
            className="relative"
            style={{ height: totalHeight + 20 }}
          >
            {hours.map((hour) => (
              <div
                key={hour}
                className="absolute inset-x-0"
                style={{
                  top: hour * PIXELS_PER_HOUR + TIMELINE_TOP_OFFSET,
                }}
              >
                <span className="absolute left-0 top-[-7px] w-9 text-right text-[10px] font-medium tabular-nums text-muted-foreground/70">
                  {formatHourLabel(hour, timeFormat)}
                </span>
                <span className="absolute left-11 right-2 h-px bg-border/50" />
              </div>
            ))}

            <div
              className={cn(
                "absolute bottom-0 left-11 right-2 top-2 rounded-lg transition-colors",
                isOver && "bg-primary/[0.05] ring-1 ring-primary/25",
              )}
            >
              {layoutColumns(blocks).map(({ item: block, column, columns }) => {
                const end = Math.min(block.start + block.duration, DAY_MINUTES);
                const height = Math.max(
                  toPixels(MIN_BLOCK_MINUTES),
                  toPixels(end - block.start),
                );
                const position = {
                  top: toPixels(block.start),
                  height,
                  left: `${(column / columns) * 100}%`,
                  width: `calc(${100 / columns}% - ${columns > 1 ? 2 : 0}px)`,
                };
                const showMeta = height >= 36;
                const range = formatClockRange(
                  block.start,
                  block.duration,
                  timeFormat,
                );

                if (block.kind === "event") {
                  return (
                    <div
                      key={`event-${block.id}`}
                      title={`${block.title} · ${range} · ${block.calendar}`}
                      className="absolute overflow-hidden rounded-lg border border-border/70 bg-muted/40 px-2 py-1"
                      style={{
                        ...position,
                        borderLeftColor: block.color ?? undefined,
                        borderLeftWidth: block.color ? 3 : undefined,
                        backgroundImage:
                          "repeating-linear-gradient(135deg, rgba(100,116,139,0.16) 0, rgba(100,116,139,0.16) 1px, transparent 1px, transparent 7px)",
                      }}
                    >
                      <p className="truncate text-[11px] font-semibold leading-tight text-foreground/80">
                        {block.title}
                      </p>
                      {showMeta && (
                        <p className="truncate text-[10px] leading-tight text-muted-foreground">
                          {block.calendar}
                        </p>
                      )}
                    </div>
                  );
                }

                const tone = toneStyles[block.tone];
                const blockTask = taskMap.get(block.id);
                const blockFolder = blockTask
                  ? folderForTask(blockTask, lists)
                  : undefined;
                const visibleFolder =
                  blockFolder && !blockFolder.isBrainDump
                    ? blockFolder
                    : undefined;

                return (
                  <button
                    type="button"
                    key={`task-${block.id}`}
                    draggable
                    onClick={() => {
                      if (blockDragRef.current) {
                        blockDragRef.current = false;
                        return;
                      }
                      onOpenTask?.(block.id);
                    }}
                    onDragStart={(event) => {
                      blockDragRef.current = true;
                      event.dataTransfer.setData("text/plain", block.id);
                      event.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnd={() => {
                      window.setTimeout(() => {
                        blockDragRef.current = false;
                      }, 0);
                    }}
                    title={
                      visibleFolder
                        ? `${block.title} · ${range} · ${visibleFolder.name}`
                        : `${block.title} · ${range}`
                    }
                    className={cn(
                      "absolute flex cursor-grab flex-col justify-start overflow-hidden rounded-lg border px-2 py-1 text-left shadow-sm transition-shadow active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      tone.block,
                      block.completed && "opacity-60",
                      onOpenTask && "hover:shadow-md",
                    )}
                    style={position}
                  >
                    <p
                      className={cn(
                        "w-full truncate text-[11px] font-semibold leading-tight",
                        block.completed && "line-through",
                      )}
                    >
                      {block.title}
                    </p>
                    {showMeta && (
                      <p
                        className={cn(
                          "mt-0.5 w-full truncate text-[10px] leading-tight tabular-nums",
                          tone.blockMeta,
                        )}
                      >
                        {range}
                        {visibleFolder ? ` · ${visibleFolder.name}` : ""}
                      </p>
                    )}
                  </button>
                );
              })}

              {nowTop !== null && (
                <div
                  className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
                  style={{ top: nowTop }}
                  aria-hidden="true"
                >
                  <span className="-ml-1 size-2 rounded-full bg-primary ring-4 ring-primary/15" />
                  <span className="h-px flex-1 bg-primary/60" />
                </div>
              )}
            </div>
          </div>
        </div>

        {isEmpty && !isOver && (
          <div className="pointer-events-none absolute left-14 right-4 top-8 z-20 rounded-xl border border-dashed border-border/70 bg-background/90 px-3 py-5 text-center">
            <p className="text-[12px] font-medium">Rien de planifié.</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Dépose une tâche ici pour lui donner un créneau.
            </p>
          </div>
        )}
      </div>

      <FocusTimer />
    </aside>
  );
}
