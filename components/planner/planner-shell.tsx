"use client";

import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  ListTodo,
  Moon,
  PanelLeft,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { BrandMark } from "@/components/brand";
import { LogoutButton } from "@/components/logout-button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { describeCalendarError } from "@/lib/planner/google-calendar";
import {
  useCalendarSources,
  useIcsEvents,
  useIcsSubscriptions,
} from "@/lib/planner/use-calendars";
import { usePlanner } from "@/lib/planner/use-planner";
import { cn } from "@/lib/utils";

import { CalendarsDialog } from "./calendars-dialog";
import { ConfirmDialog } from "./confirm-dialog";
import { DayColumn } from "./day-column";
import {
  DAY_COUNT,
  TIMEBOX_END,
  TIMEBOX_START,
  addDaysToKey,
  dayNumber,
  daysFrom,
  formatLongDate,
  formatRange,
  minutesToTime,
  timeToMinutes,
  weekdayShort,
} from "./planner-data";
import { PlannerSidebar } from "./planner-sidebar";
import { SettingsDialog } from "./settings-dialog";
import type { Priority, Task } from "./planner-types";
import { TaskDetailDialog } from "./task-detail-dialog";
import { Timebox } from "./timebox";

export function PlannerShell({
  userId,
  userName,
  userEmail,
  today,
}: {
  userId: string;
  userName: string;
  userEmail: string;
  today: string;
}) {
  const {
    tasks,
    lists,
    labels,
    settings,
    profile,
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
    saveTaskDetails,
    createList,
    deleteList,
    saveAccountSettings,
  } = usePlanner(userId, today);

  const [boardStart, setBoardStart] = useState(today);
  const [selectedDate, setSelectedDate] = useState(today);
  const [mobileView, setMobileView] = useState<"tasks" | "agenda">("tasks");
  const [dumpOpen, setDumpOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [calendarsOpen, setCalendarsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [showCompleted, setShowCompleted] = useState(true);
  const [priorityFilter, setPriorityFilter] = useState<Priority | "all">("all");
  const [pendingDelete, setPendingDelete] = useState<{
    kind: "task" | "list";
    id: string;
    label: string;
  } | null>(null);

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
  const rangeStart = dates[0];
  const rangeEnd = dates[dates.length - 1];

  const calendarSources = useCalendarSources(userId, rangeStart, rangeEnd);
  const ics = useIcsSubscriptions();
  const icsEvents = useIcsEvents(ics.subscriptions, rangeStart, rangeEnd);

  const events = useMemo(
    () => [...calendarSources.events, ...icsEvents.events],
    [calendarSources.events, icsEvents.events],
  );

  const filteredTasks = useMemo(
    () =>
      tasks.filter((task) => {
        if (!showCompleted && task.completed) return false;
        if (priorityFilter !== "all" && task.priority !== priorityFilter) {
          return false;
        }
        return true;
      }),
    [tasks, showCompleted, priorityFilter],
  );

  const openTask = openTaskId
    ? tasks.find((task) => task.id === openTaskId)
    : undefined;

  const searchResults = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    return tasks
      .filter(
        (task) =>
          task.title.toLowerCase().includes(term) ||
          (task.notes ?? "").toLowerCase().includes(term),
      )
      .slice(0, 8);
  }, [tasks, query]);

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

  function openTaskId_(id: string) {
    setOpenTaskId(id);
  }

  function requestDeleteTask(id: string) {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;
    setPendingDelete({ kind: "task", id, label: task.title });
  }

  function requestDeleteList(id: string) {
    const list = lists.find((item) => item.id === id);
    if (!list) return;
    setPendingDelete({ kind: "list", id, label: list.name });
  }

  function confirmDelete() {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setPendingDelete(null);
    if (target.kind === "task") {
      void deleteTask(target.id);
    } else {
      void deleteList(target.id);
    }
  }

  function handleSearchResult(task: Task) {
    setOpenTaskId(task.id);
    setSearchOpen(false);
    setQuery("");
  }

  async function refreshCalendars() {
    const hasGoogle = calendarSources.accounts.some(
      (account) => account.provider === "google",
    );
    // La synchro Google recharge elle-même les sources une fois terminée.
    await Promise.all([
      hasGoogle ? syncGoogle() : calendarSources.refetch(),
      icsEvents.refetch(),
    ]);
  }

  function reportCalendarError(error: unknown) {
    toast.error(
      describeCalendarError(error instanceof Error ? error.message : null),
    );
  }

  async function connectGoogle() {
    try {
      await calendarSources.connectGoogle();
    } catch (error) {
      reportCalendarError(error);
    }
  }

  async function syncGoogle() {
    try {
      const result = await calendarSources.syncGoogle();
      if (result.errors.length > 0) {
        toast.error(describeCalendarError(result.errors[0].message));
      } else {
        toast.success("Google Calendar synchronisé.");
      }
    } catch (error) {
      reportCalendarError(error);
    }
  }

  async function disconnectGoogle(accountId: string) {
    try {
      await calendarSources.disconnectGoogle(accountId);
      toast.success("Compte Google déconnecté.");
    } catch (error) {
      reportCalendarError(error);
    }
  }

  async function setWriteTarget(accountId: string, calendarId: string | null) {
    try {
      await calendarSources.setWriteTarget(accountId, calendarId);
      // L'écriture (ou le nettoyage) des événements se fait pendant la synchro.
      await calendarSources.syncGoogle();
      toast.success(
        calendarId
          ? "Tes tâches planifiées seront écrites dans ce calendrier."
          : "Écriture dans Google désactivée.",
      );
    } catch (error) {
      reportCalendarError(error);
    }
  }

  // Échec de lecture des comptes, calendriers ou événements (table, droits, réseau).
  const calendarLoadError = calendarSources.error?.message;
  useEffect(() => {
    if (!calendarLoadError) {
      return;
    }
    toast.error("Impossible de charger tes calendriers connectés.", {
      id: "calendar-sources-error",
      description: calendarLoadError,
    });
  }, [calendarLoadError]);

  // Retour du flux OAuth Google : /planner?calendar=connected|error
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get("calendar");
    if (!status) {
      return;
    }

    if (status === "connected") {
      toast.success("Google Calendar connecté.");
      if (params.get("sync")) {
        toast.error("La première synchronisation a échoué. Réessaie.");
      }
      setCalendarsOpen(true);
      void calendarSources.refetch();
    } else {
      toast.error(describeCalendarError(params.get("reason")));
    }

    window.history.replaceState(null, "", window.location.pathname);
    // Exécuté une seule fois au montage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const sidebarProps = {
    userName: profile?.full_name?.trim() || userName,
    tasks: filteredTasks,
    lists,
    brainDumpId,
    onAddTask: addDumpTask,
    onScheduleToToday: scheduleToToday,
    onToggle: toggleTask,
    onDelete: requestDeleteTask,
    onOpenTask: openTaskId_,
    onCreateList: createList,
    onDeleteList: requestDeleteList,
  };

  return (
    <div className="flex min-h-0 flex-1 text-foreground">
      {!sidebarCollapsed && (
        <PlannerSidebar
          {...sidebarProps}
          className="hidden w-[244px] shrink-0 lg:flex"
        />
      )}

      <div className="flex min-w-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Desktop toolbar */}
          <div className="hidden h-14 shrink-0 items-center justify-between gap-3 border-b planner-line px-4 lg:flex">
            <div className="flex min-w-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSidebarCollapsed((value) => !value)}
                aria-label={
                  sidebarCollapsed
                    ? "Afficher le panneau latéral"
                    : "Masquer le panneau latéral"
                }
                aria-pressed={!sidebarCollapsed}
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
                onClick={() => {
                  setSearchOpen((value) => !value);
                  if (searchOpen) setQuery("");
                }}
                aria-label="Rechercher"
                aria-pressed={searchOpen}
                className={cn(
                  "grid size-8 place-items-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  searchOpen
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Search className="size-4" />
              </button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <SlidersHorizontal className="size-3.5" />
                    <span className="hidden xl:inline">Filtrer</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Filtres</DropdownMenuLabel>
                  <DropdownMenuCheckboxItem
                    checked={showCompleted}
                    onCheckedChange={(value) =>
                      setShowCompleted(Boolean(value))
                    }
                  >
                    Afficher les terminées
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuRadioGroup
                    value={priorityFilter}
                    onValueChange={(value) =>
                      setPriorityFilter(value as Priority | "all")
                    }
                  >
                    <DropdownMenuRadioItem value="all">
                      Toutes priorités
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="high">
                      Priorité haute
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="medium">
                      Priorité moyenne
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="low">
                      Priorité basse
                    </DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>

              <ToolbarButton
                icon={<CalendarDays className="size-3.5" />}
                onClick={() => setCalendarsOpen(true)}
              >
                Calendrier
              </ToolbarButton>
              <ToolbarButton
                icon={
                  showCompleted ? (
                    <Check className="size-3.5" />
                  ) : (
                    <ListChecks className="size-3.5" />
                  )
                }
                pressed={showCompleted}
                onClick={() => setShowCompleted((value) => !value)}
              >
                Tâches
              </ToolbarButton>
              <UserMenu
                userName={profile?.full_name?.trim() || userName}
                onOpenSettings={() => setSettingsOpen(true)}
              />
            </div>
          </div>

          {searchOpen && (
            <div className="hidden shrink-0 border-b planner-line px-4 py-2 lg:block">
              <div className="relative">
                <div className="flex items-center gap-2 rounded-lg border border-input bg-card px-3 py-1.5">
                  <Search className="size-3.5 text-muted-foreground" />
                  <input
                    autoFocus
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        setSearchOpen(false);
                        setQuery("");
                      }
                    }}
                    placeholder="Rechercher une tâche ou une note…"
                    aria-label="Rechercher une tâche"
                    className="h-6 min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground/70"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setQuery("");
                    }}
                    aria-label="Fermer la recherche"
                    className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>

                {query.trim() && (
                  <div className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-lg border border-border bg-popover shadow-lg">
                    {searchResults.length === 0 ? (
                      <p className="px-3 py-3 text-[12px] text-muted-foreground">
                        Aucun résultat.
                      </p>
                    ) : (
                      searchResults.map((task) => (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => handleSearchResult(task)}
                          className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:bg-accent"
                        >
                          <span className="min-w-0 flex-1 truncate text-[13px]">
                            {task.title}
                          </span>
                          <span className="shrink-0 text-[11px] text-muted-foreground">
                            {task.scheduledDate
                              ? formatLongDate(task.scheduledDate)
                              : "Brain dump"}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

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
            <UserMenu
              userName={profile?.full_name?.trim() || userName}
              onOpenSettings={() => setSettingsOpen(true)}
            />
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
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCalendarsOpen(true)}
                  aria-label="Calendriers"
                  className="flex items-center gap-1 rounded-md border border-border/80 bg-card px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <CalendarDays className="size-3.5" />
                  Calendriers
                </button>
                <span className="text-[11px] text-muted-foreground">
                  {formatRange(dates[0], dates[dates.length - 1])}
                </span>
              </div>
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
                    tasks={filteredTasks.filter(
                      (task) => task.scheduledDate === date,
                    )}
                    events={events}
                    selected={selectedDate === date}
                    onSelect={setSelectedDate}
                    onToggle={toggleTask}
                    onDelete={requestDeleteTask}
                    onDropTask={moveTaskToDay}
                    onAddTask={addTask}
                    onOpenTask={openTaskId_}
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
                    tasks={filteredTasks.filter(
                      (task) => task.scheduledDate === selectedDate,
                    )}
                    events={events}
                    selected
                    onSelect={setSelectedDate}
                    onToggle={toggleTask}
                    onDelete={requestDeleteTask}
                    onDropTask={moveTaskToDay}
                    onAddTask={addTask}
                    onOpenTask={openTaskId_}
                    className="w-full border-r-0"
                  />
                </div>
              ) : (
                <Timebox
                  date={selectedDate}
                  today={today}
                  tasks={filteredTasks}
                  events={events}
                  onPrev={() => moveSelected(-1)}
                  onNext={() => moveSelected(1)}
                  onToday={goToday}
                  onSchedule={scheduleTask}
                  onAutoSchedule={autoSchedule}
                  onOpenTask={openTaskId_}
                  className="w-full border-l-0"
                />
              )}
            </div>

            <Timebox
              date={selectedDate}
              today={today}
              tasks={filteredTasks}
              events={events}
              onPrev={() => moveSelected(-1)}
              onNext={() => moveSelected(1)}
              onToday={goToday}
              onSchedule={scheduleTask}
              onAutoSchedule={autoSchedule}
              onOpenTask={openTaskId_}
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
              <div className="flex items-center gap-2">
                <BrandMark className="size-7 rounded-lg" />
                <span className="text-lg font-bold lowercase tracking-tight">
                  dayslot
                </span>
              </div>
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
              {...sidebarProps}
              className="min-h-0 flex-1 border-0"
            />
          </div>
        </div>
      )}

      {calendarsOpen && (
        <CalendarsDialog
          subscriptions={ics.subscriptions}
          ready={ics.ready}
          accounts={calendarSources.accounts}
          calendars={calendarSources.calendars}
          isFetching={icsEvents.isFetching || calendarSources.isPending}
          onAdd={ics.addSubscription}
          onRemove={ics.removeSubscription}
          onToggle={ics.toggleSubscription}
          onToggleServer={calendarSources.toggleVisible}
          onRefresh={refreshCalendars}
          onConnectGoogle={connectGoogle}
          onSyncGoogle={syncGoogle}
          onDisconnectGoogle={disconnectGoogle}
          onSetWriteTarget={setWriteTarget}
          onClose={() => setCalendarsOpen(false)}
        />
      )}

      {settingsOpen && profile && settings && (
        <SettingsDialog
          email={userEmail}
          profile={profile}
          settings={settings}
          onSave={saveAccountSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {openTask && (
        <TaskDetailDialog
          key={openTask.id}
          task={openTask}
          labels={labels}
          today={today}
          onClose={() => setOpenTaskId(null)}
          onSave={saveTaskDetails}
          onDelete={requestDeleteTask}
        />
      )}

      {pendingDelete && (
        <ConfirmDialog
          title={
            pendingDelete.kind === "task"
              ? "Supprimer cette tâche ?"
              : "Supprimer cette liste ?"
          }
          description={
            pendingDelete.kind === "task"
              ? `« ${pendingDelete.label} » sera définitivement supprimée de ton planning.`
              : `La liste « ${pendingDelete.label} » sera supprimée. Cette action est irréversible.`
          }
          onConfirm={confirmDelete}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
}

function ToolbarButton({
  icon,
  children,
  onClick,
  pressed,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  onClick?: () => void;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className={cn(
        "flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        pressed
          ? "bg-muted text-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {icon}
      <span className="hidden xl:inline">{children}</span>
    </button>
  );
}

function UserMenu({
  userName,
  onOpenSettings,
}: {
  userName: string;
  onOpenSettings: () => void;
}) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && theme === "system") {
      setTheme("light");
    }
  }, [mounted, setTheme, theme]);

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
        <DropdownMenuItem onSelect={onOpenSettings} className="gap-2">
          <Settings className="size-4 text-muted-foreground" />
          Paramètres
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {mounted && (
          <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
            <DropdownMenuRadioItem value="light" className="gap-2">
              <Sun className="size-4 text-muted-foreground" /> Clair
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark" className="gap-2">
              <Moon className="size-4 text-muted-foreground" /> Sombre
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
