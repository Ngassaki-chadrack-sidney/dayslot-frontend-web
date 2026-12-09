"use client";

import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Laptop,
  ListChecks,
  ListTodo,
  Moon,
  PanelLeft,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { LogoutButton } from "@/components/logout-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePlanner } from "@/lib/planner/use-planner";
import { cn } from "@/lib/utils";

import { DayColumn } from "./day-column";
import {
  DAY_COUNT,
  TIMEBOX_END,
  TIMEBOX_START,
  addDaysToKey,
  dayNumber,
  daysFrom,
  formatRange,
  minutesToTime,
  timeToMinutes,
  weekdayShort,
} from "./planner-data";
import { PlannerSidebar } from "./planner-sidebar";
import type { CalendarEvent } from "./planner-types";
import { Timebox } from "./timebox";

const events: CalendarEvent[] = [];

export function PlannerShell({
  userId,
  userName,
  today,
}: {
  userId: string;
  userName: string;
  today: string;
}) {
  const {
    tasks,
    lists,
    brainDumpId,
    isPending,
    error,
    refetch,
    addTask,
    addDumpTask,
    toggleTask,
    deleteTask,
    moveTaskToDay,
    scheduleToToday,
    scheduleTask,
  } = usePlanner(userId, today);

  const [boardStart, setBoardStart] = useState(today);
  const [selectedDate, setSelectedDate] = useState(today);
  const [mobileView, setMobileView] = useState<"tasks" | "agenda">("tasks");
  const [dumpOpen, setDumpOpen] = useState(false);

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

  function autoSchedule(id: string, date: string) {
    const task = tasks.find((item) => item.id === id);
    if (!task) {
      return;
    }

    const duration = task.durationMinutes ?? task.estimatedMinutes ?? 30;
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
          end: start + (item.durationMinutes ?? item.estimatedMinutes ?? 30),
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

  if (isPending) {
    return <PlannerLoading />;
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center"
      >
        <p className="text-sm font-medium">
          Impossible de charger ton planning.
        </p>
        <p className="max-w-sm text-xs text-muted-foreground">
          {error instanceof Error ? error.message : "Réessaie dans un instant."}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="h-8 rounded-lg border border-border/70 bg-card px-3 text-xs font-medium transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 text-foreground">
      <PlannerSidebar
        userName={userName}
        tasks={tasks}
        lists={lists}
        brainDumpId={brainDumpId}
        onAddTask={addDumpTask}
        onScheduleToToday={scheduleToToday}
        onToggle={toggleTask}
        onDelete={deleteTask}
        className="hidden w-[244px] shrink-0 lg:flex"
      />

      <div className="flex min-w-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Desktop toolbar */}
          <div className="hidden h-14 shrink-0 items-center justify-between gap-3 border-b planner-line px-4 lg:flex">
            <div className="flex min-w-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDumpOpen(true)}
                aria-label="Ouvrir le Brain dump"
                className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <PanelLeft className="size-4" />
              </button>

              <div className="mx-1 h-5 w-px bg-border/70" />

              <button
                type="button"
                onClick={goToday}
                className="flex h-8 items-center gap-1.5 rounded-md border border-border/80 bg-card px-2.5 text-[12px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Aujourd&apos;hui
                <ChevronDown className="size-3 text-muted-foreground" />
              </button>

              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => navigateWeek(-1)}
                  aria-label="Période précédente"
                  className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateWeek(1)}
                  aria-label="Période suivante"
                  className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>

            <div className="flex min-w-0 items-center gap-1">
              <button
                type="button"
                aria-label="Rechercher"
                className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Search className="size-4" />
              </button>
              <ToolbarButton icon={<SlidersHorizontal className="size-3.5" />}>
                Filtrer
              </ToolbarButton>
              <ToolbarButton icon={<CalendarDays className="size-3.5" />}>
                Calendrier
              </ToolbarButton>
              <ToolbarButton icon={<ListChecks className="size-3.5" />}>
                Tâches
              </ToolbarButton>
              <UserMenu userName={userName} />
            </div>
          </div>

          {/* Mobile toolbar */}
          <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b planner-line px-3 lg:hidden">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setDumpOpen(true)}
                aria-label="Ouvrir le Brain dump"
                className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <PanelLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={goToday}
                className="flex h-8 items-center gap-1 rounded-md border border-border/80 bg-card px-2.5 text-[12px] font-medium"
              >
                Aujourd&apos;hui
                <ChevronDown className="size-3 text-muted-foreground" />
              </button>
              <button
                type="button"
                onClick={() => navigateWeek(-1)}
                aria-label="Période précédente"
                className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => navigateWeek(1)}
                aria-label="Période suivante"
                className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
            <UserMenu userName={userName} />
          </div>

          {/* Mobile day strip + view switch */}
          <div className="flex flex-col gap-2 border-b planner-line px-3 py-2 lg:hidden">
            <div className="planner-scroll flex gap-1 overflow-x-auto">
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
                      "flex min-w-[44px] flex-1 basis-0 flex-col items-center gap-0.5 rounded-lg border px-1 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isSelected
                        ? "border-[hsl(var(--today)/0.4)] bg-[hsl(var(--today)/0.1)] text-[hsl(var(--today))]"
                        : "border-transparent text-muted-foreground hover:bg-muted",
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
                        isToday ? "bg-[hsl(var(--today))]" : "bg-transparent",
                      )}
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2">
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
              <span className="text-[11px] text-muted-foreground">
                {formatRange(dates[0], dates[dates.length - 1])}
              </span>
            </div>
          </div>

          {/* Board */}
          <div className="flex min-h-0 flex-1">
            <div className="hidden min-h-0 min-w-0 flex-1 lg:flex">
              <div className="planner-scroll flex h-full w-full overflow-x-auto">
                {dates.map((date) => (
                  <DayColumn
                    key={date}
                    date={date}
                    today={today}
                    tasks={tasks.filter((task) => task.scheduledDate === date)}
                    selected={selectedDate === date}
                    onSelect={setSelectedDate}
                    onToggle={toggleTask}
                    onDelete={deleteTask}
                    onDropTask={moveTaskToDay}
                    onAddTask={addTask}
                    className="w-[248px] shrink-0"
                  />
                ))}
              </div>
            </div>

            <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:hidden">
              {mobileView === "tasks" ? (
                <div className="flex min-h-0 flex-1">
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
                    onDropTask={moveTaskToDay}
                    onAddTask={addTask}
                    className="w-full border-r-0"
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
                  onToday={goToday}
                  onSchedule={scheduleTask}
                  onAutoSchedule={autoSchedule}
                  className="w-full border-l-0"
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
              onToday={goToday}
              onSchedule={scheduleTask}
              onAutoSchedule={autoSchedule}
              className="hidden w-[300px] shrink-0 xl:flex"
            />
          </div>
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
              <span className="text-lg font-bold lowercase tracking-tight">
                dayslot
              </span>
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
              lists={lists}
              brainDumpId={brainDumpId}
              onAddTask={addDumpTask}
              onScheduleToToday={scheduleToToday}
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

function ToolbarButton({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className="flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {icon}
      <span className="hidden xl:inline">{children}</span>
    </button>
  );
}

function UserMenu({ userName }: { userName: string }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const initial = userName.charAt(0).toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Mon compte"
          className="ml-1 grid size-8 place-items-center rounded-full bg-gradient-to-br from-amber-300 to-rose-400 text-[12px] font-semibold text-white ring-2 ring-white/70 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:ring-white/10"
        >
          {initial}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
          Connecté en tant que{" "}
          <span className="text-foreground">{userName}</span>
        </div>
        <DropdownMenuSeparator />
        {mounted && (
          <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
            <DropdownMenuRadioItem value="light" className="gap-2">
              <Sun className="size-4 text-muted-foreground" /> Clair
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark" className="gap-2">
              <Moon className="size-4 text-muted-foreground" /> Sombre
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="system" className="gap-2">
              <Laptop className="size-4 text-muted-foreground" /> Système
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        )}
        <DropdownMenuSeparator />
        <div className="p-1">
          <LogoutButton />
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function PlannerLoading() {
  return (
    <div
      className="flex flex-1 items-center justify-center gap-2 p-6 text-xs text-muted-foreground"
      role="status"
      aria-label="Chargement du planning"
    >
      <span className="size-3.5 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-primary motion-reduce:animate-none" />
      Chargement du planning…
    </div>
  );
}
