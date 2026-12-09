"use client";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Inbox,
  ListTodo,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Brand } from "@/components/brand";
import { cn } from "@/lib/utils";

import { DayColumn } from "./day-column";
import {
  BRAIN_DUMP_ID,
  DAY_COUNT,
  TIMEBOX_END,
  TIMEBOX_START,
  addDaysToKey,
  dayNumber,
  daysFrom,
  formatDuration,
  formatLongDate,
  formatRange,
  getInitialEvents,
  getInitialTasks,
  loadStoredTasks,
  makeId,
  minutesToTime,
  persistTasks,
  timeToMinutes,
  weekdayShort,
} from "./planner-data";
import { PlannerSidebar } from "./planner-sidebar";
import type { Task } from "./planner-types";
import { Timebox } from "./timebox";

export function PlannerShell({
  userName,
  today,
}: {
  userName: string;
  today: string;
}) {
  const [tasks, setTasks] = useState<Task[]>(() => getInitialTasks(today));
  const [events] = useState(() => getInitialEvents(today));
  const [boardStart, setBoardStart] = useState(today);
  const [selectedDate, setSelectedDate] = useState(today);
  const [mobileView, setMobileView] = useState<"tasks" | "agenda">("tasks");
  const [dumpOpen, setDumpOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = loadStoredTasks();
    if (stored) {
      setTasks(stored);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      persistTasks(tasks);
    }
  }, [tasks, hydrated]);

  useEffect(() => {
    if (!dumpOpen) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDumpOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dumpOpen]);

  const dates = daysFrom(boardStart, DAY_COUNT);
  const todayTasks = tasks.filter((task) => task.scheduledDate === today);
  const pendingToday = todayTasks.filter((task) => !task.completed);
  const todayMinutes = pendingToday.reduce(
    (sum, task) => sum + (task.estimatedMinutes ?? 0),
    0,
  );
  const dumpCount = tasks.filter(
    (task) => task.listId === BRAIN_DUMP_ID && !task.completed && !task.scheduledDate,
  ).length;

  function toggleTask(id: string) {
    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task,
      ),
    );
  }

  function deleteTask(id: string) {
    setTasks((current) => current.filter((task) => task.id !== id));
  }

  function addTask(date: string, title: string) {
    setTasks((current) => [
      ...current,
      {
        id: makeId(),
        title,
        listId: BRAIN_DUMP_ID,
        completed: false,
        scheduledDate: date,
      },
    ]);
  }

  function addDumpTask(title: string) {
    setTasks((current) => [
      ...current,
      {
        id: makeId(),
        title,
        listId: BRAIN_DUMP_ID,
        completed: false,
      },
    ]);
  }

  function dropTask(id: string, date: string) {
    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, scheduledDate: date } : task,
      ),
    );
  }

  function scheduleTask(id: string, date: string, start: string) {
    setTasks((current) =>
      current.map((task) =>
        task.id === id
          ? {
              ...task,
              scheduledDate: date,
              scheduledStart: start,
              durationMinutes:
                task.durationMinutes ?? task.estimatedMinutes ?? 30,
            }
          : task,
      ),
    );
  }

  function autoSchedule(id: string, date: string) {
    const task = tasks.find((item) => item.id === id);
    if (!task) {
      return;
    }

    const duration =
      task.durationMinutes ?? task.estimatedMinutes ?? 30;
    const busy = tasks
      .filter(
        (item) =>
          item.id !== id &&
          item.scheduledDate === date &&
          item.scheduledStart &&
          !item.completed,
      )
      .map((item) => {
        const start = timeToMinutes(item.scheduledStart as string);
        return {
          start,
          end:
            start + (item.durationMinutes ?? item.estimatedMinutes ?? 30),
        };
      })
      .sort((a, b) => a.start - b.start);

    let start = TIMEBOX_START * 60;
    for (let attempt = 0; attempt < 48; attempt += 1) {
      start = Math.ceil(start / 15) * 15;
      const conflict = busy.find(
        (slot) => start < slot.end && start + duration > slot.start,
      );
      if (!conflict) {
        break;
      }
      start = conflict.end;
    }

    const latest = TIMEBOX_END * 60 - duration;
    start = Math.min(start, Math.max(TIMEBOX_START * 60, latest));
    scheduleTask(id, date, minutesToTime(start));
  }

  function navigateWeek(direction: number) {
    const next = addDaysToKey(boardStart, direction * DAY_COUNT);
    setBoardStart(next);
    setSelectedDate(next);
  }

  function goToday() {
    setBoardStart(today);
    setSelectedDate(today);
  }

  function moveSelected(direction: number) {
    const next = addDaysToKey(selectedDate, direction);
    setSelectedDate(next);
    if (!dates.includes(next)) {
      setBoardStart(next);
    }
  }

  return (
    <div className="flex min-h-0 flex-1">
      <PlannerSidebar
        userName={userName}
        tasks={tasks}
        onAddTask={addDumpTask}
        onToggle={toggleTask}
        onDelete={deleteTask}
        className="hidden w-60 shrink-0 lg:flex xl:w-[248px]"
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="shrink-0 border-b border-border/60 bg-background/60">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2.5 lg:px-5">
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <h1 className="text-lg font-semibold tracking-tight">
                  Planning
                </h1>
                <span className="hidden text-xs capitalize text-muted-foreground sm:inline">
                  {formatLongDate(today)}
                </span>
              </div>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="size-1.5 rounded-full bg-primary" />
                {pendingToday.length === 0
                  ? "Journée libre"
                  : `${pendingToday.length} tâche${
                      pendingToday.length > 1 ? "s" : ""
                    } · ${formatDuration(todayMinutes)} estimées`}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="flex items-center rounded-lg border border-border/70 bg-card">
                <button
                  type="button"
                  onClick={() => navigateWeek(-1)}
                  aria-label="Semaine précédente"
                  className="grid size-7 place-items-center rounded-l-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <ChevronLeft className="size-3.5" />
                </button>
                <span className="hidden min-w-[86px] px-1 text-center text-[11px] font-medium tabular-nums text-muted-foreground sm:block">
                  {formatRange(dates[0], dates[dates.length - 1])}
                </span>
                <button
                  type="button"
                  onClick={() => navigateWeek(1)}
                  aria-label="Semaine suivante"
                  className="grid size-7 place-items-center rounded-r-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <ChevronRight className="size-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={goToday}
                className="h-7 rounded-lg border border-border/70 bg-card px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="sm:hidden">Auj.</span>
                <span className="hidden sm:inline">Aujourd&apos;hui</span>
              </button>

              <button
                type="button"
                onClick={() => setDumpOpen(true)}
                className="flex h-7 items-center gap-1.5 rounded-lg border border-border/70 bg-card px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
              >
                <Inbox className="size-3.5 text-muted-foreground" />
                <span className="hidden sm:inline">Brain dump</span>
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-semibold tabular-nums text-muted-foreground">
                  {dumpCount}
                </span>
              </button>
            </div>
          </div>

          <div className="flex gap-1 overflow-x-auto px-3 pb-2 lg:hidden">
            {dates.map((date) => {
              const isSelected = date === selectedDate;
              const isToday = date === today;
              return (
                <button
                  key={date}
                  type="button"
                  onClick={() => setSelectedDate(date)}
                  aria-pressed={isSelected}
                  className={cn(
                    "flex min-w-0 flex-1 basis-0 flex-col items-center gap-0.5 rounded-xl border px-1 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isSelected
                      ? "border-primary/35 bg-primary/10 text-primary"
                      : "border-transparent text-muted-foreground hover:bg-accent",
                  )}
                >
                  <span className="text-[9px] font-semibold uppercase tracking-[0.08em]">
                    {weekdayShort(date)}
                  </span>
                  <span className="text-sm font-semibold tabular-nums leading-none">
                    {dayNumber(date)}
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 size-1 rounded-full",
                      isToday ? "bg-primary" : "bg-transparent",
                    )}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 px-3 pb-2 lg:hidden">
            <div className="inline-flex rounded-lg bg-muted p-0.5">
              <button
                type="button"
                onClick={() => setMobileView("tasks")}
                aria-pressed={mobileView === "tasks"}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                  mobileView === "tasks"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground",
                )}
              >
                <ListTodo className="size-3.5" />
                Tâches
              </button>
              <button
                type="button"
                onClick={() => setMobileView("agenda")}
                aria-pressed={mobileView === "agenda"}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                  mobileView === "agenda"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground",
                )}
              >
                <CalendarDays className="size-3.5" />
                Agenda
              </button>
            </div>
            <span className="truncate text-[11px] capitalize text-muted-foreground">
              {formatLongDate(selectedDate)}
            </span>
          </div>
        </div>

        <div className="flex min-h-0 flex-1">
          <div className="hidden min-h-0 min-w-0 flex-1 overflow-x-auto lg:block">
            <div className="flex h-full gap-2.5 px-4 py-3">
              {dates.map((date) => (
                <DayColumn
                  key={date}
                  date={date}
                  today={today}
                  tasks={tasks.filter(
                    (task) => task.scheduledDate === date,
                  )}
                  selected={selectedDate === date}
                  onSelect={setSelectedDate}
                  onToggle={toggleTask}
                  onDelete={deleteTask}
                  onDropTask={dropTask}
                  onAddTask={addTask}
                  className="w-[258px] shrink-0 snap-start"
                />
              ))}
            </div>
          </div>

          <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:hidden">
            {mobileView === "tasks" ? (
              <div className="flex min-h-0 flex-1 p-3">
                <DayColumn
                  date={selectedDate}
                  today={today}
                  tasks={tasks.filter(
                    (task) => task.scheduledDate === selectedDate,
                  )}
                  selected
                  onSelect={setSelectedDate}
                  onToggle={toggleTask}
                  onDelete={deleteTask}
                  onDropTask={dropTask}
                  onAddTask={addTask}
                  className="flex-1"
                />
              </div>
            ) : (
              <Timebox
                date={selectedDate}
                today={today}
                tasks={tasks}
                events={events}
                onPrev={() => moveSelected(-1)}
                onNext={() => moveSelected(1)}
                onSchedule={scheduleTask}
                onAutoSchedule={autoSchedule}
                className="border-l-0"
              />
            )}
          </div>

          <Timebox
            date={selectedDate}
            today={today}
            tasks={tasks}
            events={events}
            onPrev={() => moveSelected(-1)}
            onNext={() => moveSelected(1)}
            onSchedule={scheduleTask}
            onAutoSchedule={autoSchedule}
            className="hidden w-[316px] shrink-0 xl:flex"
          />
        </div>
      </div>

      {dumpOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Fermer le Brain dump"
            onClick={() => setDumpOpen(false)}
            className="absolute inset-0 bg-background/70 backdrop-blur-sm"
          />
          <div className="ds-rise-sm absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col border-r border-border bg-background shadow-2xl">
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-border/60 px-4">
              <Brand href="/protected" />
              <button
                type="button"
                onClick={() => setDumpOpen(false)}
                aria-label="Fermer"
                className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" />
              </button>
            </div>
            <PlannerSidebar
              userName={userName}
              tasks={tasks}
              onAddTask={addDumpTask}
              onToggle={toggleTask}
              onDelete={deleteTask}
              className="min-h-0 flex-1 border-0"
            />
          </div>
        </div>
      )}
    </div>
  );
}
