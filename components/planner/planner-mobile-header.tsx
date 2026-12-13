"use client";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ListTodo,
  PanelLeft,
} from "lucide-react";

import { cn } from "@/lib/utils";

import { dayNumber, formatRange, weekdayShort } from "./planner-data";
import { UserMenu } from "./user-menu";

export type MobileView = "tasks" | "agenda";

const views = [
  { key: "tasks", label: "Tâches", icon: ListTodo },
  { key: "agenda", label: "Agenda", icon: CalendarDays },
] as const;

/** En-tête des petits écrans : navigation, bande des jours, choix de la vue. */
export function PlannerMobileHeader({
  dates,
  today,
  selectedDate,
  onSelectDate,
  view,
  onViewChange,
  onOpenDump,
  onToday,
  onPrevWeek,
  onNextWeek,
  onOpenCalendars,
  userName,
  onOpenSettings,
}: {
  dates: string[];
  today: string;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  view: MobileView;
  onViewChange: (view: MobileView) => void;
  onOpenDump: () => void;
  onToday: () => void;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onOpenCalendars: () => void;
  userName: string;
  onOpenSettings: () => void;
}) {
  return (
    <div className="shrink-0 lg:hidden">
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b planner-line px-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenDump}
            aria-label="Ouvrir le Brain dump"
            className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <PanelLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={onToday}
            className="flex h-8 items-center rounded-md border border-border/80 bg-card px-2.5 text-[12px] font-medium"
          >
            Aujourd&apos;hui
          </button>
          <button
            type="button"
            onClick={onPrevWeek}
            aria-label="Période précédente"
            className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={onNextWeek}
            aria-label="Période suivante"
            className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
        <UserMenu userName={userName} onOpenSettings={onOpenSettings} />
      </div>

      <div className="flex flex-col gap-2 border-b planner-line px-3 py-2">
        <div className="planner-scroll flex gap-1 overflow-x-auto">
          {dates.map((date) => {
            const isSelected = date === selectedDate;
            const isToday = date === today;
            return (
              <button
                key={date}
                type="button"
                onClick={() => onSelectDate(date)}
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
            {views.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onViewChange(item.key)}
                aria-pressed={view === item.key}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                  view === item.key
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground",
                )}
              >
                <item.icon className="size-3.5" />
                {item.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenCalendars}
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
    </div>
  );
}
