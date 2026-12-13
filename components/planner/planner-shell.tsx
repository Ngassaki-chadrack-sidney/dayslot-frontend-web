"use client";

import { X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { BrandMark } from "@/components/brand";
import { describeCalendarError } from "@/lib/planner/google-calendar";
import {
  useCalendarSources,
  useIcsEvents,
  useIcsSubscriptions,
} from "@/lib/planner/use-calendars";
import { usePlanner } from "@/lib/planner/use-planner";

import { CalendarsDialog } from "./calendars-dialog";
import { ConfirmDialog } from "./confirm-dialog";
import { DayColumn } from "./day-column";
import {
  DAY_COUNT,
  TIMEBOX_END,
  TIMEBOX_START,
  addDaysToKey,
  daysFrom,
  formatTimeOfDay,
  minutesToTime,
  timeToMinutes,
  toDateKey,
  toTimeFormat,
} from "./planner-data";
import { PlannerMobileHeader, type MobileView } from "./planner-mobile-header";
import { PlannerSearch } from "./planner-search";
import { PlannerSidebar } from "./planner-sidebar";
import { PlannerToolbar } from "./planner-toolbar";
import { SettingsDialog } from "./settings-dialog";
import type { Priority, Task } from "./planner-types";
import { TaskDetailDialog } from "./task-detail-dialog";
import { Timebox } from "./timebox";
import { findFreeSlot } from "./timeline";
import PlannerLoading from "./PlannerLoading";

function blockDuration(task: Task) {
  return task.durationMinutes ?? task.estimatedMinutes ?? 30;
}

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
    renameList,
    setListCollapsed,
    setListEmoji,
    addListTask,
    moveTaskToList,
    deleteList,
    saveAccountSettings,
  } = usePlanner(userId, today);

  const [boardStart, setBoardStart] = useState(today);
  const [selectedDate, setSelectedDate] = useState(today);
  const [mobileView, setMobileView] = useState<MobileView>("tasks");
  const [dumpOpen, setDumpOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [calendarsOpen, setCalendarsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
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

  const timeFormat = toTimeFormat(settings?.time_format);

  /** Place la tâche dans le premier trou libre : ni réunion, ni passé. */
  function autoSchedule(id: string, date: string) {
    const task = tasks.find((item) => item.id === id);
    if (!task) {
      return;
    }

    // `tasks` et non `filteredTasks` : un filtre ne libère pas de créneau.
    const busy = [
      ...tasks
        .filter(
          (item) =>
            item.id !== id &&
            item.scheduledDate === date &&
            item.scheduledStart &&
            !item.completed,
        )
        .map((item) => ({
          start: timeToMinutes(item.scheduledStart as string),
          duration: blockDuration(item),
        })),
      ...events
        .filter((event) => event.date === date && !event.allDay)
        .map((event) => ({
          start: timeToMinutes(event.start),
          duration: timeToMinutes(event.end) - timeToMinutes(event.start),
        })),
    ];

    const now = new Date();
    let from = TIMEBOX_START * 60;
    if (date === toDateKey(now)) {
      from = Math.max(from, now.getHours() * 60 + now.getMinutes());
    }

    const start = findFreeSlot({
      busy,
      duration: blockDuration(task),
      from,
      until: TIMEBOX_END * 60,
    });

    if (start === null) {
      toast.error(
        `Pas de créneau libre assez long avant ${formatTimeOfDay(TIMEBOX_END * 60, timeFormat)}.`,
        { description: "Choisis une heure dans la fiche de la tâche." },
      );
      return;
    }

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

  function handleSearchResult(id: string) {
    setOpenTaskId(id);
    setSearchOpen(false);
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

  const displayedName = profile?.full_name?.trim() || userName;

  const sidebarProps = {
    userName: displayedName,
    tasks: filteredTasks,
    lists,
    brainDumpId,
    onAddTask: addDumpTask,
    onScheduleToToday: scheduleToToday,
    onToggle: toggleTask,
    onDelete: requestDeleteTask,
    onOpenTask: setOpenTaskId,
    onCreateList: createList,
    onRenameList: renameList,
    onSetListCollapsed: setListCollapsed,
    onSetListEmoji: setListEmoji,
    onAddListTask: addListTask,
    onMoveTaskToList: moveTaskToList,
    onDeleteList: requestDeleteList,
  };

  const columnProps = {
    today,
    events,
    lists,
    timeFormat,
    onSelect: setSelectedDate,
    onToggle: toggleTask,
    onDelete: requestDeleteTask,
    onDropTask: moveTaskToDay,
    onAddTask: addTask,
    onOpenTask: setOpenTaskId,
  };

  const timeboxProps = {
    date: selectedDate,
    today,
    tasks: filteredTasks,
    events,
    lists,
    timeFormat,
    onPrev: () => moveSelected(-1),
    onNext: () => moveSelected(1),
    onToday: goToday,
    onSchedule: scheduleTask,
    onAutoSchedule: autoSchedule,
    onOpenTask: setOpenTaskId,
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
          <PlannerToolbar
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebar={() => setSidebarCollapsed((value) => !value)}
            onToday={goToday}
            onPrevWeek={() => navigateWeek(-1)}
            onNextWeek={() => navigateWeek(1)}
            searchOpen={searchOpen}
            onToggleSearch={() => setSearchOpen((value) => !value)}
            showCompleted={showCompleted}
            onShowCompletedChange={setShowCompleted}
            priorityFilter={priorityFilter}
            onPriorityFilterChange={setPriorityFilter}
            onOpenCalendars={() => setCalendarsOpen(true)}
            userName={displayedName}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          {searchOpen && (
            <PlannerSearch
              tasks={tasks}
              lists={lists}
              onSelect={handleSearchResult}
              onClose={() => setSearchOpen(false)}
            />
          )}

          <PlannerMobileHeader
            dates={dates}
            today={today}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            view={mobileView}
            onViewChange={setMobileView}
            onOpenDump={() => setDumpOpen(true)}
            onToday={goToday}
            onPrevWeek={() => navigateWeek(-1)}
            onNextWeek={() => navigateWeek(1)}
            onOpenCalendars={() => setCalendarsOpen(true)}
            userName={displayedName}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          {/* Board */}
          <div className="flex min-h-0 flex-1">
            <div className="hidden min-h-0 min-w-0 flex-1 lg:flex">
              <div className="planner-scroll flex h-full w-full overflow-x-auto">
                {dates.map((date) => (
                  <DayColumn
                    key={date}
                    {...columnProps}
                    date={date}
                    tasks={filteredTasks.filter(
                      (task) => task.scheduledDate === date,
                    )}
                    selected={selectedDate === date}
                    className="w-[248px] shrink-0"
                  />
                ))}
              </div>
            </div>

            <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:hidden">
              {mobileView === "tasks" ? (
                <div className="flex min-h-0 flex-1">
                  <DayColumn
                    {...columnProps}
                    date={selectedDate}
                    tasks={filteredTasks.filter(
                      (task) => task.scheduledDate === selectedDate,
                    )}
                    selected
                    className="w-full border-r-0"
                  />
                </div>
              ) : (
                <Timebox {...timeboxProps} className="w-full border-l-0" />
              )}
            </div>

            <Timebox
              {...timeboxProps}
              className="hidden w-[272px] shrink-0 lg:flex xl:w-[300px]"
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
          lists={lists}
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
              : "Supprimer ce dossier ?"
          }
          description={
            pendingDelete.kind === "task"
              ? `« ${pendingDelete.label} » sera définitivement supprimée de ton planning.`
              : `Le dossier « ${pendingDelete.label} » sera supprimé. Ses tâches seront déplacées vers le Brain dump.`
          }
          onConfirm={confirmDelete}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
}
