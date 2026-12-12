"use client";

import {
  Brain,
  CalendarClock,
  Pause,
  Plus,
  Timer,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type ComponentType } from "react";
import {
  AnimatePresence,
  useInView,
  useReducedMotion,
  type Variants,
} from "motion/react";
import * as m from "motion/react-m";

import {
  DayColumn,
  TaskRow,
  usePhase,
} from "@/components/landing/feature-visuals";
import { cn } from "@/lib/utils";
import { t } from "@/lib/motion";

type VisualProps = { playing: boolean; reduced: boolean };

type Step = {
  number: string;
  icon: LucideIcon;
  label: string;
  title: string;
  text: string;
  duration: number;
  Visual: ComponentType<VisualProps>;
};

const easeOut: [number, number, number, number] = [0.22, 1, 0.36, 1];
const easeInOut: [number, number, number, number] = [0.65, 0, 0.35, 1];

const steps: Step[] = [
  {
    number: "01",
    icon: Brain,
    label: "Brain dump",
    title: "Vide ta tête",
    text: "Déverse toutes tes tâches dans le Brain dump, sans dates ni décisions. C'est rangé, c'est sorti de ta tête.",
    duration: 6400,
    Visual: BrainDumpVisual,
  },
  {
    number: "02",
    icon: CalendarClock,
    label: "Planifier aujourd'hui",
    title: "Choisis ce qui rentre",
    text: "Glisse sur aujourd'hui seulement ce que la journée peut réellement porter. Le reste attend, sans culpabilité.",
    duration: 5600,
    Visual: PickVisual,
  },
  {
    number: "03",
    icon: Timer,
    label: "Timebox",
    title: "Timeboxe et enchaîne",
    text: "Place chaque tâche à côté de tes événements, lance le timer et suis ta journée en un coup d'œil.",
    duration: 5800,
    Visual: TimeboxVisual,
  },
];

const panelVariants: Variants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 24 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -24 }),
};

export function HowItWorks() {
  const [{ active, direction }, setState] = useState({
    active: 0,
    direction: 1,
  });
  const panelRef = useRef<HTMLDivElement>(null);
  const inView = useInView(panelRef, { amount: 0.4 });
  const reduced = useReducedMotion() ?? false;
  const playing = inView && !reduced;

  const goTo = (index: number) =>
    setState((prev) =>
      prev.active === index
        ? prev
        : { active: index, direction: index > prev.active ? 1 : -1 },
    );
  const next = () =>
    setState((prev) => ({
      active: (prev.active + 1) % steps.length,
      direction: 1,
    }));

  const {
    Visual: ActiveVisual,
    icon: ActiveIcon,
    label: activeLabel,
  } = steps[active];

  return (
    <section
      id="methode"
      className="mx-auto w-full max-w-6xl px-5 py-20 lg:py-24"
    >
      <m.div
        className="mb-12 flex flex-col items-start gap-4"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={t.slow}
      >
        <span className="inline-flex items-center rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
          La méthode
        </span>
        <h2 className="max-w-2xl text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl">
          Trois gestes pour alléger ta tête.
        </h2>
        <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
          Pas de système compliqué à apprendre. Une routine simple, du matin au
          soir.
        </p>
      </m.div>

      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <ol className="flex flex-col">
          {steps.map((step, index) => {
            const isActive = index === active;
            return (
              <li key={step.number}>
                <div className="h-px bg-border">
                  {isActive && (
                    <m.div
                      className="h-0.5 origin-left -translate-y-px bg-primary"
                      initial={{ scaleX: reduced ? 1 : 0 }}
                      animate={{ scaleX: playing || reduced ? 1 : 0 }}
                      transition={
                        playing
                          ? { duration: step.duration / 1000, ease: "linear" }
                          : { duration: 0 }
                      }
                      onAnimationComplete={(definition) => {
                        if (
                          playing &&
                          (definition as { scaleX?: number }).scaleX === 1
                        )
                          next();
                      }}
                    />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => goTo(index)}
                  aria-expanded={isActive}
                  aria-controls="methode-demo"
                  className="group flex w-full gap-4 rounded-md py-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                >
                  <span
                    className={cn(
                      "pt-1 text-sm font-medium tabular-nums transition-colors",
                      isActive ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    {step.number}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span
                      className={cn(
                        "text-lg font-semibold tracking-tight transition-colors sm:text-xl",
                        isActive
                          ? "text-foreground"
                          : "text-muted-foreground group-hover:text-foreground",
                      )}
                    >
                      {step.title}
                    </span>
                    <m.span
                      initial={false}
                      animate={{
                        height: isActive ? "auto" : 0,
                        opacity: isActive ? 1 : 0,
                      }}
                      transition={{ duration: 0.3, ease: easeOut }}
                      className="block overflow-hidden"
                    >
                      <span className="block max-w-md pt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                        {step.text}
                      </span>
                    </m.span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div
          ref={panelRef}
          id="methode-demo"
          className="flex aspect-[4/5] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xl shadow-black/5 sm:aspect-[4/3]"
        >
          <div className="flex items-center gap-3 border-b border-border/70 px-4 py-3">
            <div className="flex gap-1.5" aria-hidden>
              <span className="size-3 rounded-full bg-[#FF5F57]" />
              <span className="size-3 rounded-full bg-[#FEBC2E]" />
              <span className="size-3 rounded-full bg-[#28C840]" />
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <m.span
                key={active}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
              >
                <ActiveIcon className="size-3.5" />
                {activeLabel}
              </m.span>
            </AnimatePresence>
          </div>
          <div className="relative flex-1">
            <AnimatePresence initial={false} custom={direction}>
              <m.div
                key={active}
                custom={direction}
                variants={panelVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={t.base}
                className="absolute inset-0 p-4 sm:p-6"
              >
                <ActiveVisual playing={playing} reduced={reduced} />
              </m.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 01 — Brain dump : on tape, ça tombe dans la liste
 * ------------------------------------------------------------------------- */

const DUMP = [
  "Appeler le garage",
  "Préparer la démo",
  "Payer la facture internet",
  "Lire le brief client",
  "Réserver le resto vendredi",
];
const DUMP_TIMING = [700, 850, 850, 850, 850, 850, 1500] as const;

function BrainDumpVisual({ playing, reduced }: VisualProps) {
  const phase = usePhase(DUMP_TIMING, playing);
  const count = reduced ? DUMP.length : Math.min(phase, DUMP.length);
  const typing = count < DUMP.length ? DUMP[count] : null;
  const items = DUMP.slice(0, count).reverse();

  return (
    <DayColumn label="Brain dump" date="sans date" className="h-full">
      <div aria-hidden className="flex min-h-0 flex-1 flex-col">
        <div className="mb-3 flex items-center gap-2 rounded-lg bg-background px-3 py-2.5 text-xs  sm:text-[13px] border">
          <Plus className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="flex min-w-0 flex-1 items-center">
            {typing ? (
              <m.span
                key={typing}
                className="inline-block overflow-hidden whitespace-nowrap"
                initial={{ width: 0 }}
                animate={{ width: "auto" }}
                transition={{ duration: 0.5, ease: "linear" }}
              >
                {typing}
              </m.span>
            ) : (
              <span className="truncate text-muted-foreground">
                Ajouter une tâche…
              </span>
            )}
            <span className="ml-px h-3.5 w-px shrink-0 animate-pulse bg-foreground" />
          </span>
          <kbd className="hidden rounded border border-border px-1.5 font-sans text-[10px] text-muted-foreground sm:inline">
            Entrée
          </kbd>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden">
          <AnimatePresence initial={false}>
            {items.map((label) => (
              <m.div
                key={label}
                className="overflow-hidden"
                initial={{ height: 0, opacity: 0, y: -8 }}
                animate={{ height: "auto", opacity: 1, y: 0 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: easeOut }}
              >
                <div className="pb-2">
                  <TaskRow label={label} />
                </div>
              </m.div>
            ))}
          </AnimatePresence>
        </div>

        <p className="flex items-center gap-1.5 pt-2 text-[11px] text-muted-foreground">
          <Brain className="size-3.5" />
          <span className="tabular-nums">{count}</span>
          {count > 1 ? "tâches sorties de ta tête" : "tâche sortie de ta tête"}
        </p>
      </div>
    </DayColumn>
  );
}

/* ----------------------------------------------------------------------------
 * 02 — Choisir : deux tâches quittent le Brain dump pour aujourd'hui
 * ------------------------------------------------------------------------- */

const PICK_TASKS = [
  { id: "garage", label: "Appeler le garage" },
  { id: "demo", label: "Préparer la démo" },
  { id: "facture", label: "Payer la facture internet" },
  { id: "brief", label: "Lire le brief client" },
  { id: "resto", label: "Réserver le resto vendredi" },
];
const PICKED = ["demo", "brief"];
const PICK_TIMING = [900, 650, 600, 650, 2600] as const;
const MOVED_BY_PHASE = [0, 0, 1, 1, 2];
const HOURS_BY_PHASE = [0, 0, 2, 2, 3];
const CAPACITY = 6;

function PickVisual({ playing, reduced }: VisualProps) {
  const looped = usePhase(PICK_TIMING, playing);
  const phase = reduced ? 4 : looped;
  const moved = MOVED_BY_PHASE[phase];
  const flying = phase === 1 ? 0 : phase === 3 ? 1 : null;
  const hours = HOURS_BY_PHASE[phase];

  const sourceRefs = useRef<Array<HTMLDivElement | null>>([]);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [deltas, setDeltas] = useState([
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ]);

  // Mesure au départ du vol : la liste de gauche a fini de se refermer, le slot cible ne bouge pas en s'ouvrant.
  useEffect(() => {
    if (flying === null) return;
    const from = sourceRefs.current[flying]?.getBoundingClientRect();
    const to = slotRefs.current[flying]?.getBoundingClientRect();
    if (!from || !to) return;
    setDeltas((prev) =>
      prev.map((delta, index) =>
        index === flying
          ? { x: to.left - from.left, y: to.top - from.top }
          : delta,
      ),
    );
  }, [flying]);

  return (
    <div aria-hidden className="grid h-full grid-cols-2 gap-2.5 sm:gap-3">
      <DayColumn
        label="Brain dump"
        date={`${PICK_TASKS.length - moved} tâches`}
        className="h-full"
      >
        <div className="flex flex-col">
          {PICK_TASKS.map((task) => {
            const k = PICKED.indexOf(task.id);
            const gone = k !== -1 && moved > k;
            const isFlying = k !== -1 && flying === k;
            return (
              <m.div
                key={task.id}
                initial={false}
                animate={{ height: gone ? 0 : "auto" }}
                transition={{ duration: 0.4, ease: easeOut }}
                className={cn(gone && "invisible overflow-hidden")}
              >
                <m.div
                  ref={
                    k === -1
                      ? undefined
                      : (element) => {
                          sourceRefs.current[k] = element;
                        }
                  }
                  className={cn("relative pb-2", isFlying && "z-10")}
                  initial={false}
                  animate={{
                    x: isFlying ? deltas[k].x : 0,
                    y: isFlying ? deltas[k].y : 0,
                    rotate: isFlying ? [0, -3, 0] : 0,
                  }}
                  transition={
                    isFlying
                      ? { duration: 0.6, ease: easeInOut }
                      : { duration: 0 }
                  }
                >
                  <TaskRow label={task.label} lifted={isFlying} />
                </m.div>
              </m.div>
            );
          })}
        </div>
        <AnimatePresence>
          {moved === PICKED.length && (
            <m.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, delay: 0.3 }}
              className="mt-auto pt-2 text-[11px] text-muted-foreground"
            >
              Le reste attend, sans culpabilité.
            </m.p>
          )}
        </AnimatePresence>
      </DayColumn>

      <DayColumn
        label="Aujourd'hui"
        date="mar. 14"
        tone={moved > 0 || flying !== null ? "active" : "default"}
        className="h-full"
      >
        {PICKED.map((id, k) => {
          const task = PICK_TASKS.find((item) => item.id === id);
          const open = moved > k || flying === k;
          return (
            <m.div
              key={id}
              ref={(element) => {
                slotRefs.current[k] = element;
              }}
              initial={false}
              animate={{ height: open ? "auto" : 0 }}
              transition={{ duration: 0.4, ease: easeOut }}
              className="overflow-hidden"
            >
              <div className={cn("pb-2", moved <= k && "invisible")}>
                <TaskRow label={task?.label ?? ""} />
              </div>
            </m.div>
          );
        })}

        <AnimatePresence>
          {moved === 0 && flying === null && (
            <m.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-[11px] leading-snug text-muted-foreground"
            >
              Glisse ici ce que la journée peut porter
            </m.p>
          )}
        </AnimatePresence>

        <div className="mt-auto pt-3">
          <div className="mb-1.5 flex justify-between gap-2 text-[11px] text-muted-foreground">
            <span>Capacité</span>
            <span className="tabular-nums">
              {hours} h sur {CAPACITY} h
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-border">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
              style={{ width: `${(hours / CAPACITY) * 100}%` }}
            />
          </div>
        </div>
      </DayColumn>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * 03 — Timebox : les tâches prennent place, le timer démarre
 * ------------------------------------------------------------------------- */

const TB_START = 9;
const TB_SPAN = 4;
const TB_HOURS = [9, 10, 11, 12, 13];
const TB_EVENT = { title: "Réunion d'équipe", from: 10, to: 10.5 };
const TB_TASKS = [
  { title: "Lire le brief client", from: 9, to: 10 },
  { title: "Préparer la démo", from: 10.5, to: 12.5 },
];
const TIMEBOX_TIMING = [600, 600, 700, 3800] as const;
const BOX_SECONDS = 60 * 60;

const tbStyle = (from: number, to: number) => ({
  top: `${((from - TB_START) / TB_SPAN) * 100}%`,
  height: `${((to - from) / TB_SPAN) * 100}%`,
});

const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

function TimeboxVisual({ playing, reduced }: VisualProps) {
  const looped = usePhase(TIMEBOX_TIMING, playing);
  const phase = reduced ? 3 : looped;
  const placed = Math.min(phase, TB_TASKS.length);
  const running = phase === 3;
  const [remaining, setRemaining] = useState(BOX_SECONDS);

  useEffect(() => {
    if (!playing) return;
    if (phase !== 3) {
      setRemaining(BOX_SECONDS);
      return;
    }
    const id = window.setInterval(
      () => setRemaining((seconds) => Math.max(0, seconds - 20)),
      100,
    );
    return () => window.clearInterval(id);
  }, [phase, playing]);

  const shown = reduced ? 42 * 60 + 18 : remaining;
  const now = TB_START + (BOX_SECONDS - shown) / BOX_SECONDS;

  return (
    <div aria-hidden className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold sm:text-sm">Mardi 14</span>
        <span className="text-[11px] tabular-nums text-muted-foreground">
          {placed} sur {TB_TASKS.length} timeboxées
        </span>
      </div>

      <div className="grid min-h-0 flex-1 gap-3 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.3fr)]">
        <div className="hidden flex-col gap-2 rounded-xl border border-border bg-muted/50 p-3 sm:flex">
          <span className="mb-0.5 text-xs font-semibold">Aujourd&apos;hui</span>
          {TB_TASKS.map((task) => (
            <TaskRow key={task.title} label={task.title} />
          ))}
          <AnimatePresence>
            {running && (
              <m.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: easeOut }}
                className="mt-auto flex items-center gap-3 rounded-lg bg-primary px-3 py-2.5 text-primary-foreground"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] opacity-80">En cours</p>
                  <p className="truncate text-xs font-medium">
                    {TB_TASKS[0].title}
                  </p>
                </div>
                <span className="text-base font-semibold tabular-nums">
                  {clock(shown)}
                </span>
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-foreground/15">
                  <Pause className="size-3.5" />
                </span>
              </m.div>
            )}
          </AnimatePresence>
        </div>

        <div className="relative min-h-0 py-2">
          <div className="relative h-full">
            {TB_HOURS.map((hour, index) => (
              <div
                key={hour}
                className="absolute inset-x-0 flex -translate-y-1/2 items-center gap-2"
                style={{ top: `${(index / TB_SPAN) * 100}%` }}
              >
                <span className="w-7 shrink-0 text-[10px] tabular-nums text-muted-foreground">
                  {hour}h
                </span>
                <span className="h-px flex-1 bg-border" />
              </div>
            ))}

            <div className="absolute inset-y-0 left-9 right-0">
              <div
                className="absolute inset-x-0 p-px"
                style={tbStyle(TB_EVENT.from, TB_EVENT.to)}
              >
                <div className="flex h-full items-center rounded-md border border-border bg-muted px-2 text-[11px] font-medium text-muted-foreground">
                  <span className="truncate">{TB_EVENT.title}</span>
                </div>
              </div>

              <AnimatePresence>
                {TB_TASKS.slice(0, placed).map((task, index) => {
                  const live = running && index === 0;
                  return (
                    <m.div
                      key={task.title}
                      className="absolute inset-x-0 p-px"
                      style={tbStyle(task.from, task.to)}
                      initial={{ opacity: 0, x: -14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3, ease: easeOut }}
                    >
                      <div
                        className={cn(
                          "flex h-full items-start justify-between gap-2 overflow-hidden rounded-md border-l-[3px] border-primary bg-primary/15 px-2 py-1 text-[11px] transition-shadow duration-300",
                          live && "ring-2 ring-primary/30",
                        )}
                      >
                        <span className="truncate font-medium text-foreground">
                          {task.title}
                        </span>
                        {live && (
                          <span className="shrink-0 rounded bg-primary px-1.5 font-medium tabular-nums text-primary-foreground sm:hidden">
                            {clock(shown)}
                          </span>
                        )}
                      </div>
                    </m.div>
                  );
                })}
              </AnimatePresence>

              {running && (
                <div
                  className="absolute inset-x-0 z-10 flex items-center transition-[top] duration-100 ease-linear"
                  style={{ top: `${((now - TB_START) / TB_SPAN) * 100}%` }}
                >
                  <span className="-ml-1 size-2 rounded-full bg-red-500" />
                  <span className="h-px flex-1 bg-red-500" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
