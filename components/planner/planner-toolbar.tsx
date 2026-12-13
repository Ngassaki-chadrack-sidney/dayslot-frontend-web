"use client";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  PanelLeft,
  Search,
  SlidersHorizontal,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import type { Priority } from "./planner-types";
import { UserMenu } from "./user-menu";

/** Barre d'outils des écrans larges (à partir de `lg`). */
export function PlannerToolbar({
  sidebarCollapsed,
  onToggleSidebar,
  onToday,
  onPrevWeek,
  onNextWeek,
  searchOpen,
  onToggleSearch,
  showCompleted,
  onShowCompletedChange,
  priorityFilter,
  onPriorityFilterChange,
  onOpenCalendars,
  userName,
  onOpenSettings,
}: {
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onToday: () => void;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  searchOpen: boolean;
  onToggleSearch: () => void;
  showCompleted: boolean;
  onShowCompletedChange: (value: boolean) => void;
  priorityFilter: Priority | "all";
  onPriorityFilterChange: (value: Priority | "all") => void;
  onOpenCalendars: () => void;
  userName: string;
  onOpenSettings: () => void;
}) {
  const filtersActive = !showCompleted || priorityFilter !== "all";

  return (
    <div className="hidden h-14 shrink-0 items-center justify-between gap-3 border-b planner-line px-4 lg:flex">
      <div className="flex min-w-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleSidebar}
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
          onClick={onToday}
          className="flex h-8 items-center rounded-md border border-border/80 bg-card px-2.5 text-[12px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Aujourd&apos;hui
        </button>

        <div className="flex items-center">
          <button
            type="button"
            onClick={onPrevWeek}
            aria-label="Période précédente"
            className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={onNextWeek}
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
          onClick={onToggleSearch}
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
              aria-label={filtersActive ? "Filtrer (filtres actifs)" : "Filtrer"}
              className={cn(
                "flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                filtersActive
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground",
              )}
            >
              <SlidersHorizontal className="size-3.5" />
              <span className="hidden xl:inline">Filtrer</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Filtres</DropdownMenuLabel>
            <DropdownMenuCheckboxItem
              checked={showCompleted}
              onCheckedChange={(value) => onShowCompletedChange(Boolean(value))}
            >
              Afficher les terminées
            </DropdownMenuCheckboxItem>
            <DropdownMenuSeparator />
            <DropdownMenuRadioGroup
              value={priorityFilter}
              onValueChange={(value) =>
                onPriorityFilterChange(value as Priority | "all")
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

        <button
          type="button"
          onClick={onOpenCalendars}
          aria-label="Calendrier"
          className="flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <CalendarDays className="size-3.5" />
          <span className="hidden xl:inline">Calendrier</span>
        </button>
        <UserMenu userName={userName} onOpenSettings={onOpenSettings} />
      </div>
    </div>
  );
}
