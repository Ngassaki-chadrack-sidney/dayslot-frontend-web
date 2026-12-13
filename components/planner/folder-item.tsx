"use client";

import {
  ChevronDown,
  MoreHorizontal,
  Pencil,
  Plus,
  Smile,
  Trash2,
} from "lucide-react";
import { useState } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import { toneStyles } from "./planner-data";
import type { Task, TaskList } from "./planner-types";
import { SidebarTaskRow } from "./sidebar-task-row";

const FOLDER_EMOJIS = [
  "📁",
  "🧠",
  "💼",
  "🏠",
  "💡",
  "🎯",
  "📚",
  "🛒",
  "✈️",
  "🎨",
  "💪",
  "🌱",
];

export function FolderItem({
  list,
  tasks,
  lists,
  onToggleCollapsed,
  onRename,
  onSetEmoji,
  onDelete,
  onAddTask,
  onMoveTaskToList,
  onToggleTask,
  onScheduleToToday,
  onDeleteTask,
  onOpenTask,
}: {
  list: TaskList;
  tasks: Task[];
  lists: TaskList[];
  onToggleCollapsed: (id: string, collapsed: boolean) => void;
  onRename: (id: string, name: string) => void;
  onSetEmoji: (id: string, emoji: string | null) => void;
  onDelete: (id: string) => void;
  onAddTask: (listId: string, title: string) => void;
  onMoveTaskToList: (taskId: string, listId: string) => void;
  onToggleTask: (id: string) => void;
  onScheduleToToday: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onOpenTask: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(list.name);
  const [taskDraft, setTaskDraft] = useState("");
  const [isOver, setIsOver] = useState(false);

  const tone = toneStyles[list.tone];
  const listTasks = tasks.filter(
    (task) => task.listId === list.id && !task.scheduledDate && !task.completed,
  );
  const count = listTasks.length;

  function startEditing() {
    setDraft(list.name);
    setEditing(true);
  }

  function commitRename() {
    if (!editing) return;
    setEditing(false);
    const trimmed = draft.trim();
    if (trimmed && trimmed !== list.name) {
      onRename(list.id, trimmed);
    }
  }

  function submitTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = taskDraft.trim();
    if (!title) return;
    onAddTask(list.id, title);
    setTaskDraft("");
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setIsOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsOver(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setIsOver(false);
        const id = event.dataTransfer.getData("text/plain");
        if (!id) return;
        onMoveTaskToList(id, list.id);
        if (list.collapsed) {
          onToggleCollapsed(list.id, false);
        }
      }}
      className={cn(
        "rounded-xl border border-transparent px-1 py-1 transition-colors",
        isOver && "border-primary/30 bg-primary/[0.04]",
      )}
    >
      <div className="group flex items-center gap-1.5 rounded-lg px-1 py-1 text-[13px] text-foreground/90 transition-colors hover:bg-muted/60">
        <button
          type="button"
          onClick={() => onToggleCollapsed(list.id, !list.collapsed)}
          aria-label={
            list.collapsed
              ? `Déplier le dossier ${list.name}`
              : `Replier le dossier ${list.name}`
          }
          aria-expanded={!list.collapsed}
          className="grid size-5 shrink-0 place-items-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronDown
            className={cn(
              "size-3.5 transition-transform",
              list.collapsed && "-rotate-90",
            )}
          />
        </button>

        {list.emoji ? (
          <span className="w-3.5 shrink-0 text-center text-xs leading-none">
            {list.emoji}
          </span>
        ) : (
          <span className={cn("size-2 shrink-0 rounded-full", tone.dot)} />
        )}

        {editing ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              commitRename();
            }}
            className="min-w-0 flex-1"
          >
            <input
              autoFocus
              value={draft}
              maxLength={80}
              onChange={(event) => setDraft(event.target.value)}
              onBlur={commitRename}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setEditing(false);
                }
              }}
              aria-label={`Renommer le dossier ${list.name}`}
              className="h-6 w-full rounded border border-input bg-background px-1.5 text-[13px] outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </form>
        ) : (
          <button
            type="button"
            onDoubleClick={startEditing}
            title="Double-clique pour renommer"
            className="min-w-0 flex-1 truncate text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {list.name}
          </button>
        )}

        <span className="text-[11px] tabular-nums text-muted-foreground">
          {count > 0 ? count : ""}
        </span>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Options du dossier ${list.name}`}
              title="Options"
              className="grid size-5 shrink-0 place-items-center rounded text-muted-foreground/70 opacity-0 transition-opacity hover:bg-muted hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 [@media(hover:none)]:opacity-100"
            >
              <MoreHorizontal className="size-3.5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onSelect={startEditing} className="gap-2">
              <Pencil className="size-3.5" />
              Renommer
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className="gap-2">
                <Smile className="size-3.5" />
                Emoji
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="p-1">
                <div className="grid grid-cols-6 gap-0.5">
                  {FOLDER_EMOJIS.map((emoji) => (
                    <DropdownMenuItem
                      key={emoji}
                      onSelect={() => onSetEmoji(list.id, emoji)}
                      className="justify-center px-0 py-1 text-base"
                    >
                      {emoji}
                    </DropdownMenuItem>
                  ))}
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => onSetEmoji(list.id, null)}
                  className="justify-center text-[12px]"
                >
                  Aucun emoji
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => onDelete(list.id)}
              className="gap-2 text-destructive focus:text-destructive"
            >
              <Trash2 className="size-3.5" />
              Supprimer
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {!list.collapsed && (
        <div className="mt-1.5 flex flex-col gap-1.5 pl-5 pr-0.5">
          {listTasks.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border/70 px-3 py-4 text-center">
              <p className="text-[12px] text-muted-foreground">
                Dossier vide. Ajoute une tâche.
              </p>
            </div>
          ) : (
            listTasks.map((task) => (
              <SidebarTaskRow
                key={task.id}
                task={task}
                lists={lists}
                currentListId={list.id}
                onToggle={onToggleTask}
                onScheduleToToday={onScheduleToToday}
                onDelete={onDeleteTask}
                onOpenTask={onOpenTask}
                onMoveToList={onMoveTaskToList}
              />
            ))
          )}

          <form onSubmit={submitTask}>
            <div className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/60 focus-within:bg-muted/60">
              <button
                type="submit"
                aria-label={`Ajouter une tâche dans ${list.name}`}
                title="Ajouter"
                className="grid size-5 shrink-0 place-items-center rounded-full border border-dashed border-muted-foreground/40 text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Plus className="size-3" />
              </button>
              <input
                value={taskDraft}
                onChange={(event) => setTaskDraft(event.target.value)}
                placeholder="Ajouter une tâche"
                aria-label={`Ajouter une tâche dans ${list.name}`}
                className="h-6 min-w-0 flex-1 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground/70"
              />
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
