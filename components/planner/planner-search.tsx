"use client";

import { Search, X } from "lucide-react";
import { useMemo, useState } from "react";

import { folderForTask, formatLongDate } from "./planner-data";
import type { Task, TaskList } from "./planner-types";

/** Monté seulement quand la recherche est ouverte : la saisie repart de zéro. */
export function PlannerSearch({
  tasks,
  lists,
  onSelect,
  onClose,
}: {
  tasks: Task[];
  lists: TaskList[];
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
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

  return (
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
                onClose();
              }
            }}
            placeholder="Rechercher une tâche ou une note…"
            aria-label="Rechercher une tâche"
            className="h-6 min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground/70"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la recherche"
            className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>

        {query.trim() && (
          <div className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-lg border border-border bg-popover shadow-lg">
            {results.length === 0 ? (
              <p className="px-3 py-3 text-[12px] text-muted-foreground">
                Aucun résultat.
              </p>
            ) : (
              results.map((task) => {
                const folder = folderForTask(task, lists);
                const meta = task.scheduledDate
                  ? formatLongDate(task.scheduledDate)
                  : "Non planifiée";
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onSelect(task.id)}
                    className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:bg-accent"
                  >
                    <span className="min-w-0 flex-1 truncate text-[13px]">
                      {task.title}
                    </span>
                    <span className="shrink-0 truncate text-[11px] text-muted-foreground">
                      {folder ? `${folder.name} · ${meta}` : meta}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
