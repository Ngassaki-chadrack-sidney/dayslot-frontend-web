"use client";

import {
  ChevronLeft,
  ChevronRight,
  Clock3,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import {
  PIXELS_PER_HOUR,
  TIMEBOX_END,
  TIMEBOX_START,
  dayNumber,
  formatClockRange,
  formatDuration,
  minutesToTime,
  timeToMinutes,
  toneStyles,
  weekdayShort,
} from "./planner-data";
import type { CalendarEvent, PlannerBlock, Task } from "./planner-types";

const totalHeight = (TIMEBOX_END - TIMEBOX_START) * PIXELS_PER_HOUR;
const hours = Array.from(
  { length: TIMEBOX_END - TIMEBOX_START + 1 },
  (_, index) => TIMEBOX_START + index,
);

const TIMELINE_TOP_OFFSET = 8;
const DEFAULT_FOCUS_SECONDS = 25 * 60;
const MAX_FOCUS_MINUTES = 999;
const FOCUS_PRESETS = [5, 15, 25, 45, 60];

function clampFocusSeconds(minutes: number, seconds: number) {
  const safeMinutes = Math.min(
    MAX_FOCUS_MINUTES,
    Math.max(0, Number.isFinite(minutes) ? Math.floor(minutes) : 0),
  );
  const safeSeconds = Math.min(
    59,
    Math.max(0, Number.isFinite(seconds) ? Math.floor(seconds) : 0),
  );
  return safeMinutes * 60 + safeSeconds;
}

function splitFocusSeconds(total: number) {
  return {
    minutes: Math.floor(total / 60),
    seconds: total % 60,
  };
}

function formatFocusClock(total: number) {
  const { minutes, seconds } = splitFocusSeconds(Math.max(0, total));
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function Timebox({
  date,
  today,
  tasks,
  events,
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
  const [duration, setDuration] = useState(DEFAULT_FOCUS_SECONDS);
  const [remaining, setRemaining] = useState(DEFAULT_FOCUS_SECONDS);
  const [running, setRunning] = useState(false);
  const [editingDuration, setEditingDuration] = useState(false);
  const [minutesInput, setMinutesInput] = useState("25");
  const [secondsInput, setSecondsInput] = useState("00");
  const blockDragRef = useRef(false);
  const alarmRef = useRef<HTMLAudioElement | null>(null);

  function stopAlarm() {
    const alarm = alarmRef.current;
    if (!alarm) return;
    alarm.pause();
    alarm.currentTime = 0;
  }

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const interval = window.setInterval(tick, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!running) {
      return;
    }
    const interval = window.setInterval(() => {
      setRemaining((value) => Math.max(0, value - 1));
    }, 1_000);
    return () => window.clearInterval(interval);
  }, [running]);

  useEffect(() => {
    if (remaining !== 0) {
      return;
    }
    setRunning(false);
    const alarm = alarmRef.current;
    if (!alarm) {
      return;
    }
    alarm.currentTime = 0;
    alarm.play().catch(() => {});
  }, [remaining]);

  const dayTasks = tasks.filter((task) => task.scheduledDate === date);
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
        15,
        timeToMinutes(event.end) - timeToMinutes(event.start),
      ),
      calendar: event.calendar,
      color: event.color,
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

  function openDurationEditor() {
    stopAlarm();
    const { minutes, seconds } = splitFocusSeconds(duration);
    setMinutesInput(String(minutes));
    setSecondsInput(String(seconds).padStart(2, "0"));
    setRunning(false);
    setEditingDuration(true);
  }

  function applyDuration(nextDuration: number) {
    if (nextDuration <= 0) {
      return;
    }
    stopAlarm();
    setDuration(nextDuration);
    setRemaining(nextDuration);
    setRunning(false);
    setEditingDuration(false);
  }

  function handleDurationSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    applyDuration(
      clampFocusSeconds(
        Number.parseInt(minutesInput || "0", 10),
        Number.parseInt(secondsInput || "0", 10),
      ),
    );
  }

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
    const minutes = Math.min(
      Math.max(TIMEBOX_START * 60 + snapped, TIMEBOX_START * 60),
      TIMEBOX_END * 60 - 15,
    );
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
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => onAutoSchedule(task.id, date)}
                  title="Placer au prochain créneau libre"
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

      <div className="planner-scroll min-h-0 flex-1 overflow-y-auto">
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
              <div
                key={hour}
                className="absolute inset-x-0"
                style={{ top: top + 8 }}
              >
                <span className="absolute left-0 top-[-7px] w-9 text-right text-[10px] font-medium tabular-nums text-muted-foreground/70">
                  {hour}h
                </span>
                <span className="absolute left-11 right-2 h-px bg-border/50" />
              </div>
            );
          })}

          <div
            className={cn(
              "absolute bottom-0 left-11 right-2 top-2 rounded-lg transition-colors",
              isOver && "bg-primary/[0.05] ring-1 ring-primary/25",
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
                18,
                ((end - start) / 60) * PIXELS_PER_HOUR,
              );
              const showMeta = height >= 36;

              if (block.kind === "event") {
                return (
                  <div
                    key={block.id}
                    className="absolute inset-x-0 overflow-hidden rounded-lg border border-border/70 bg-muted/40 px-2 py-1"
                    style={{
                      top,
                      height,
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

              return (
                <button
                  type="button"
                  key={block.id}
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
                  title="Glisser pour déplacer"
                  className={cn(
                    "absolute inset-x-0 cursor-grab overflow-hidden rounded-lg border px-2 py-1 text-left shadow-sm transition-shadow active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    tone.block,
                    block.completed && "opacity-60",
                    onOpenTask && "hover:shadow-md",
                  )}
                  style={{ top, height }}
                >
                  <p
                    className={cn(
                      "truncate text-[11px] font-semibold leading-tight",
                      block.completed && "line-through",
                    )}
                  >
                    {block.title}
                  </p>
                  {showMeta && (
                    <p
                      className={cn(
                        "mt-0.5 truncate text-[10px] leading-tight tabular-nums",
                        tone.blockMeta,
                      )}
                    >
                      {formatClockRange(block.start, block.duration)}
                    </p>
                  )}
                </button>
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

            {blocks.length === 0 &&
              unscheduled.length === 0 &&
              allDayEvents.length === 0 &&
              !isOver && (
                <div className="absolute inset-x-2 top-8 rounded-xl border border-dashed border-border/70 bg-background/40 px-3 py-5 text-center">
                  <p className="text-[12px] font-medium">Rien de planifié.</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Dépose une tâche ici pour lui donner un créneau.
                  </p>
                </div>
              )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2 border-t planner-line px-3 py-2.5">
        <div className="relative flex min-w-0 items-center gap-1.5">
          {editingDuration && (
            <>
              <button
                type="button"
                aria-label="Fermer le réglage du timer"
                tabIndex={-1}
                onClick={() => setEditingDuration(false)}
                className="fixed inset-0 z-40 cursor-default"
              />
              <form
                onSubmit={handleDurationSubmit}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setEditingDuration(false);
                  }
                }}
                className="absolute bottom-full left-0 z-50 mb-2 w-60 rounded-xl border bg-popover p-3 text-popover-foreground shadow-lg"
              >
                <p className="text-[11px] font-semibold">Durée du focus</p>
                <div className="mt-2 flex items-end gap-1.5">
                  <label className="flex-1">
                    <span className="text-[10px] font-medium text-muted-foreground">
                      Minutes
                    </span>
                    <Input
                      autoFocus
                      inputMode="numeric"
                      value={minutesInput}
                      onChange={(event) =>
                        setMinutesInput(
                          event.target.value.replace(/\D/g, "").slice(0, 3),
                        )
                      }
                      className="mt-1 h-8 px-2 text-center text-[13px] tabular-nums"
                    />
                  </label>
                  <span className="pb-1.5 text-[13px] text-muted-foreground">
                    :
                  </span>
                  <label className="w-16">
                    <span className="text-[10px] font-medium text-muted-foreground">
                      Secondes
                    </span>
                    <Input
                      inputMode="numeric"
                      value={secondsInput}
                      onChange={(event) =>
                        setSecondsInput(
                          event.target.value.replace(/\D/g, "").slice(0, 2),
                        )
                      }
                      className="mt-1 h-8 px-2 text-center text-[13px] tabular-nums"
                    />
                  </label>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {FOCUS_PRESETS.map((minutes) => (
                    <button
                      key={minutes}
                      type="button"
                      onClick={() => applyDuration(minutes * 60)}
                      className={cn(
                        "rounded-md border border-border/70 px-2 py-1 text-[11px] font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        duration === minutes * 60 &&
                          "border-primary/40 bg-primary/10 text-primary",
                      )}
                    >
                      {minutes} min
                    </button>
                  ))}
                </div>
                <div className="mt-2.5 flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingDuration(false)}
                    className="rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="rounded-md bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Valider
                  </button>
                </div>
              </form>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              stopAlarm();
              setRunning(false);
              setRemaining(duration);
            }}
            aria-label="Réinitialiser le timer"
            title="Réinitialiser"
            className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <RotateCcw className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={openDurationEditor}
            aria-label="Modifier la durée du timer"
            title="Modifier la durée"
            className="flex min-w-0 flex-col items-start rounded-md px-1 py-0.5 text-left leading-tight transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              Focus
            </span>
            <span className="text-[13px] font-semibold tabular-nums">
              {formatFocusClock(remaining)}
            </span>
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            stopAlarm();
            if (remaining === 0) {
              setRemaining(duration);
            }
            setRunning((value) => !value);
          }}
          aria-label={
            running ? "Mettre le timer en pause" : "Démarrer le timer"
          }
          title={running ? "Pause" : "Démarrer"}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-foreground text-background shadow-sm transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          {running ? (
            <Pause className="size-3.5 fill-current" />
          ) : (
            <Play className="size-3.5 fill-current" />
          )}
        </button>
      </div>

      <audio
        ref={alarmRef}
        src="/sounds/alarm.wav"
        preload="auto"
        className="hidden"
        aria-hidden="true"
      />
    </aside>
  );
}
