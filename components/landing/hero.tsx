"use client";

import { ArrowRight, CheckCircle2, Circle, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { fadeUp, staggerContainer, t } from "@/lib/motion";

type PreviewTask = {
  id: number;
  title: string;
  meta?: string;
  done: boolean;
};

const initialTasks: PreviewTask[] = [
  { id: 1, title: "Répondre aux emails", meta: "15 min", done: true },
  { id: 2, title: "Préparer la démo produit", meta: "45 min", done: false },
  { id: 3, title: "Séance de sport", meta: "30 min", done: false },
];

function parseMinutes(meta?: string) {
  if (!meta) return 0;
  const match = meta.match(/(\d+)\s*min/);
  return match ? Number(match[1]) : 0;
}

function formatPill(tasks: PreviewTask[]) {
  const remaining = tasks.filter((task) => !task.done);
  if (remaining.length === 0) return "Journée bouclée";

  const minutes = remaining.reduce(
    (sum, task) => sum + parseMinutes(task.meta),
    0,
  );
  if (minutes === 0) return `${remaining.length} à faire`;

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins} min`;
  return mins === 0 ? `${hours} h` : `${hours} h ${mins}`;
}

export function Hero() {
  const [tasks, setTasks] = useState<PreviewTask[]>(initialTasks);
  const [draft, setDraft] = useState("");
  const nextId = useRef(initialTasks.length + 1);

  const handleAdd = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const title = draft.trim();
    if (!title) return;

    setTasks((prev) => [...prev, { id: nextId.current++, title, done: false }]);
    setDraft("");
    toast.success("Tâche ajoutée", {
      description: `« ${title} » rejoint ta journée.`,
    });
  };

  const toggleTask = (id: number) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, done: !task.done } : task,
      ),
    );
  };

  const removeTask = (task: PreviewTask) => {
    const index = tasks.findIndex((item) => item.id === task.id);
    setTasks((prev) => prev.filter((item) => item.id !== task.id));
    toast("Tâche retirée", {
      description: task.title,
      action: {
        label: "Annuler",
        onClick: () =>
          setTasks((prev) => {
            const next = [...prev];
            next.splice(Math.min(index, next.length), 0, task);
            return next;
          }),
      },
    });
  };

  return (
    <section className="relative overflow-hidden">
      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 px-5 pb-20 pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pb-28 lg:pt-24">
        <m.div
          className="flex flex-col items-start gap-6"
          variants={staggerContainer(0.09, 0.05)}
          initial="hidden"
          animate="show"
        >
          <m.h1
            variants={fadeUp}
            className="max-w-xl text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl"
          >
            Ta journée,{" "}
            <span className="bg-gradient-to-br from-primary to-[#2CC5B0] bg-clip-text text-transparent">
              claire
            </span>{" "}
            dès le matin.
          </m.h1>

          <m.p
            variants={fadeUp}
            className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg"
          >
            dayslot t&apos;aide à vider ta tête, choisir ce qui compte
            aujourd&apos;hui et le placer dans ton agenda. Simple, gratuit, sans
            friction.
          </m.p>

          <m.div variants={fadeUp} className="flex flex-col gap-3 sm:flex-row">
            <Button
              asChild
              size="lg"
              className="h-12 px-6 text-sm font-semibold active:scale-[0.98]"
            >
              <Link href="/auth/sign-up">
                Commencer gratuitement
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 px-6 text-sm font-medium active:scale-[0.98]"
            >
              <Link href="/auth/login">J&apos;ai déjà un compte</Link>
            </Button>
          </m.div>

          <m.p
            variants={fadeUp}
            className="flex items-center gap-2 text-sm text-muted-foreground"
          >
            <CheckCircle2 className="size-4 text-primary" />
            Aucune carte bancaire. Toutes les fonctionnalités sont gratuites.
          </m.p>
        </m.div>

        <m.div
          className="relative mx-auto w-full max-w-md"
          initial={{ opacity: 0, y: 26, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ ...t.slow, delay: 0.2 }}
        >
          <div className="rounded-2xl border border-border bg-card p-4 shadow-2xl shadow-black/10">
            <div className="flex items-center justify-between px-1 pb-3">
              <div className="flex flex-col">
                <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Aujourd&apos;hui
                </span>
                <span className="text-lg font-semibold tracking-tight">
                  Ma journée
                </span>
              </div>
              <span
                key={formatPill(tasks)}
                className="ds-pop rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary"
              >
                {formatPill(tasks)}
              </span>
            </div>

            <ul className="flex flex-col gap-2">
              <AnimatePresence initial={false}>
                {tasks.map((task) => (
                  <m.li
                    key={task.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{
                      opacity: 0,
                      height: 0,
                      transition: { ...t.fast, duration: 0.2 },
                    }}
                    transition={t.base}
                    className="overflow-hidden"
                  >
                    <div className="group flex items-center gap-3 rounded-xl border border-border/70 bg-background/60 px-3 py-3 transition-colors hover:border-border hover:bg-background">
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        aria-pressed={task.done}
                        aria-label={
                          task.done
                            ? `Décocher « ${task.title} »`
                            : `Cocher « ${task.title} »`
                        }
                        className="shrink-0 transition-transform active:scale-90"
                      >
                        {task.done ? (
                          <CheckCircle2 className="size-5 text-primary" />
                        ) : (
                          <Circle className="size-5 text-muted-foreground/50 transition-colors group-hover:text-muted-foreground" />
                        )}
                      </button>
                      <span
                        className={
                          task.done
                            ? "min-w-0 flex-1 truncate text-sm text-muted-foreground line-through"
                            : "min-w-0 flex-1 truncate text-sm font-medium"
                        }
                      >
                        {task.title}
                      </span>
                      {task.meta && (
                        <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                          {task.meta}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => removeTask(task)}
                        aria-label={`Retirer « ${task.title} »`}
                        className="shrink-0 rounded-md p-1 text-muted-foreground opacity-0 transition-all hover:bg-muted hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  </m.li>
                ))}
              </AnimatePresence>
            </ul>

            <form
              onSubmit={handleAdd}
              className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-border px-3 py-1.5 transition-colors focus-within:border-primary/50 focus-within:bg-background"
            >
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={80}
                placeholder="Ajouter une tâche…"
                aria-label="Ajouter une tâche à la journée"
                className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Ajouter la tâche"
                className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground transition-all hover:bg-primary/90 active:scale-95 disabled:opacity-40"
              >
                <Plus className="size-4" />
              </button>
            </form>
          </div>
        </m.div>
      </div>
    </section>
  );
}
