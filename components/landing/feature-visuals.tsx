"use client";

import {
  AnimatePresence,
  useInView,
  useReducedMotion,
  type Variants,
} from "motion/react";
import * as m from "motion/react-m";
import {
  Check,
  Heart,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

const easeOut: [number, number, number, number] = [0.22, 1, 0.36, 1];
const easeInOut: [number, number, number, number] = [0.65, 0, 0.35, 1];

/* ----------------------------------------------------------------------------
 * Hooks
 * ------------------------------------------------------------------------- */

function usePlayback<T extends Element>(once = false) {
  const ref = useRef<T>(null);
  const inView = useInView(ref, { amount: 0.35, once });
  const reduced = useReducedMotion() ?? false;
  return { ref, playing: inView && !reduced, reduced };
}

/** Boucle sur des phases de durées fixes, uniquement quand le visuel est visible. */
export function usePhase(durations: readonly number[], enabled: boolean) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const id = window.setTimeout(
      () => setPhase((current) => (current + 1) % durations.length),
      durations[phase],
    );
    return () => window.clearTimeout(id);
  }, [phase, enabled, durations]);

  return phase;
}

/* ----------------------------------------------------------------------------
 * Primitives
 * ------------------------------------------------------------------------- */

type TaskTone = "default" | "late" | "carried";

export function TaskRow({
  label,
  done = false,
  tone = "default",
  lifted = false,
}: {
  label: string;
  done?: boolean;
  tone?: TaskTone;
  lifted?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs shadow-sm transition-[border-color,background-color,box-shadow] duration-300 sm:text-[13px]",
        tone === "default" && "border-border bg-background",
        tone === "late" &&
          "border-amber-500/50 bg-amber-50 dark:bg-amber-500/10",
        tone === "carried" &&
          "border-primary/40 bg-background ring-2 ring-primary/15",
        lifted && "shadow-lg shadow-black/10",
      )}
    >
      <span
        className={cn(
          "grid size-4 shrink-0 place-items-center rounded-full border",
          done
            ? "border-primary bg-primary text-primary-foreground"
            : "border-muted-foreground/40",
        )}
      >
        {done && <Check className="size-2.5" strokeWidth={3} />}
      </span>
      <span
        className={cn(
          "min-w-0 flex-1 truncate",
          done && "text-muted-foreground line-through",
        )}
      >
        {label}
      </span>
      {tone === "late" && (
        <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-amber-500" />
      )}
      {tone === "carried" && (
        <RotateCcw className="size-3 shrink-0 text-primary" />
      )}
    </div>
  );
}

export function DayColumn({
  label,
  date,
  tone = "default",
  className,
  children,
}: {
  label: string;
  date: string;
  tone?: "default" | "muted" | "active";
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col rounded-xl border p-2.5 transition-[background-color,border-color,opacity] duration-500 sm:p-3",
        tone === "active"
          ? "border-primary/30 bg-primary/5"
          : "border-border bg-muted/50",
        tone === "muted" && "opacity-60",
        className,
      )}
    >
      <div className="mb-2.5 flex items-baseline justify-between gap-2">
        <span className="truncate text-xs font-semibold sm:text-sm">
          {label}
        </span>
        <span className="shrink-0 text-[11px] text-muted-foreground">
          {date}
        </span>
      </div>
      {children}
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * Rollover : la tâche non terminée quitte aujourd'hui et atterrit sur demain
 * ------------------------------------------------------------------------- */

// idle → minuit → déplacement → demain prêt
const ROLLOVER_TIMING = [1600, 1400, 900, 2600] as const;
const ROLLOVER_CLOCK = ["18:30", "23:59", "00:00", "08:00"];
const ROLLOVER_CAPTION = [
  "Fin de journée",
  "Une tâche reste ouverte",
  "Rollover en cours",
  "Demain est prêt",
];

export function RolloverVisual() {
  const { ref, playing, reduced } = usePlayback<HTMLDivElement>();
  const looped = usePhase(ROLLOVER_TIMING, playing);
  const phase = reduced ? 3 : looped;

  const sourceRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const [delta, setDelta] = useState({ x: 0, y: 0 });

  // Mesure juste avant le départ : la cible (haut de la liste de demain) ne bouge pas pendant l'ouverture du slot.
  useEffect(() => {
    if (phase !== 1) return;
    const from = sourceRef.current?.getBoundingClientRect();
    const to = slotRef.current?.getBoundingClientRect();
    if (from && to) setDelta({ x: to.left - from.left, y: to.top - from.top });
  }, [phase]);

  const night = phase === 1 || phase === 2;
  const flying = phase === 2;
  const landed = phase === 3;

  return (
    <div ref={ref} aria-hidden className="flex h-full flex-col gap-3 sm:gap-4">
      <div className="flex items-center justify-between gap-3">
        <AnimatePresence mode="wait" initial={false}>
          <m.span
            key={phase}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="truncate text-xs font-medium text-muted-foreground"
          >
            {ROLLOVER_CAPTION[phase]}
          </m.span>
        </AnimatePresence>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium tabular-nums">
          {night ? (
            <Moon className="size-3.5 text-primary" />
          ) : (
            <Sun className="size-3.5 text-amber-500" />
          )}
          {ROLLOVER_CLOCK[phase]}
        </span>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-2 gap-2.5 sm:gap-3">
        <DayColumn
          label="Aujourd'hui"
          date="mar. 14"
          tone={landed ? "muted" : "default"}
        >
          <div className="flex flex-col gap-2">
            <TaskRow label="Répondre à Léa" done />
            <TaskRow label="Revue du design" done />
            {!landed && (
              <m.div
                ref={sourceRef}
                className="relative z-10"
                initial={{ opacity: 0 }}
                animate={{
                  opacity: 1,
                  x: flying ? delta.x : 0,
                  y: flying ? delta.y : 0,
                  rotate: flying ? [0, -3, 0] : 0,
                  scale: flying ? [1, 1.05, 1] : 1,
                }}
                transition={{
                  duration: flying ? 0.7 : 0.3,
                  ease: easeInOut,
                }}
              >
                <TaskRow
                  label="Préparer la démo"
                  tone={night ? "late" : "default"}
                  lifted={flying}
                />
              </m.div>
            )}
          </div>
          <AnimatePresence>
            {landed && (
              <m.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, delay: 0.15 }}
                className="mt-auto flex items-center gap-1.5 pt-2 text-[11px] text-muted-foreground"
              >
                <Check className="size-3" /> Journée bouclée
              </m.p>
            )}
          </AnimatePresence>
        </DayColumn>

        <DayColumn
          label="Demain"
          date="mer. 15"
          tone={phase >= 2 ? "active" : "default"}
        >
          <m.div
            ref={slotRef}
            initial={false}
            animate={{ height: phase >= 2 ? "auto" : 0 }}
            transition={{ duration: 0.45, ease: easeOut }}
            className="overflow-hidden"
          >
            <div className={cn("pb-2", !landed && "invisible")}>
              <TaskRow label="Préparer la démo" tone="carried" />
            </div>
          </m.div>
          <div className="flex flex-col gap-2">
            <TaskRow label="Appel fournisseur" />
            <TaskRow label="Sport à 18h" />
          </div>
        </DayColumn>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * Focus timer : lance → pause → remise à zéro
 * ------------------------------------------------------------------------- */

const FOCUS_SECONDS = 25 * 60;
const TIMER_TIMING = [5200, 1700, 1300] as const;
const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function TimerVisual() {
  const { ref, playing, reduced } = usePlayback<HTMLDivElement>();
  const phase = usePhase(TIMER_TIMING, playing);
  const [remaining, setRemaining] = useState(FOCUS_SECONDS);

  useEffect(() => {
    if (!playing) return;
    if (phase === 2) {
      setRemaining(FOCUS_SECONDS);
      return;
    }
    if (phase !== 0) return;
    const id = window.setInterval(
      () => setRemaining((seconds) => Math.max(0, seconds - 12)),
      100,
    );
    return () => window.clearInterval(id);
  }, [phase, playing]);

  const shown = reduced ? 18 * 60 + 42 : remaining;
  const running = !reduced && phase === 0;
  const paused = !reduced && phase === 1;
  const resetting = phase === 2;
  const time = `${String(Math.floor(shown / 60)).padStart(2, "0")}:${String(shown % 60).padStart(2, "0")}`;

  return (
    <div ref={ref} aria-hidden className="flex h-full flex-col gap-3 sm:gap-4">
      <div className="flex items-center gap-3 rounded-lg border border-border bg-background px-3 py-2">
        <span className="h-7 w-1 shrink-0 rounded-full bg-primary" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium sm:text-[13px]">
            Préparer la démo
          </p>
          <p className="text-[11px] text-muted-foreground">
            Timebox 10:00 – 10:25
          </p>
        </div>
        <div className="flex shrink-0 gap-1">
          {[0, 1, 2, 3].map((session) => (
            <span
              key={session}
              className={cn(
                "size-1.5 rounded-full",
                session === 0 && "bg-primary",
                session === 1 &&
                  (running ? "animate-pulse bg-primary/60" : "bg-primary/40"),
                session > 1 && "bg-border",
              )}
            />
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center">
        <m.div
          className="relative aspect-square h-full max-h-48"
          animate={{ opacity: paused ? [1, 0.55, 1] : 1 }}
          transition={
            paused ? { duration: 1.4, repeat: Infinity } : { duration: 0.2 }
          }
        >
          <svg viewBox="0 0 120 120" className="size-full -rotate-90">
            <circle
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              strokeWidth="6"
              className="stroke-border"
            />
            <circle
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              strokeWidth="6"
              strokeLinecap="round"
              className="stroke-primary"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - shown / FOCUS_SECONDS)}
              style={{
                transition: resetting
                  ? "stroke-dashoffset 0.8s cubic-bezier(0.22, 1, 0.36, 1)"
                  : "stroke-dashoffset 0.1s linear",
              }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">
              {time}
            </span>
            <AnimatePresence mode="wait" initial={false}>
              <m.span
                key={paused ? "pause" : "focus"}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.18 }}
                className="text-[11px] font-medium text-muted-foreground"
              >
                {paused ? "En pause" : "Focus"}
              </m.span>
            </AnimatePresence>
          </div>
        </m.div>
      </div>

      <div className="flex items-center justify-center gap-3">
        <m.span
          className="grid size-9 place-items-center rounded-full border border-border bg-background text-muted-foreground"
          animate={{ scale: resetting ? [1, 0.88, 1] : 1 }}
          transition={{ duration: 0.25 }}
        >
          <RotateCcw className="size-4" />
        </m.span>
        <m.span
          className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground shadow-md shadow-primary/20"
          animate={{ scale: paused ? [1, 0.88, 1] : 1 }}
          transition={{ duration: 0.25 }}
        >
          {running ? (
            <Pause className="size-4" />
          ) : (
            <Play className="size-4 translate-x-px" />
          )}
        </m.span>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * Todo + calendrier : les tâches se glissent dans les créneaux libres
 * ------------------------------------------------------------------------- */

const DAY_START = 9;
const DAY_SPAN = 4;
const HOURS = [9, 10, 11, 12, 13];
const MEETINGS = [
  { title: "Point d'équipe", from: 9.5, to: 10 },
  { title: "Déjeuner", from: 12, to: 13 },
];
const PLANNED = [
  { title: "Rédiger le brief", from: 9, to: 9.5 },
  { title: "Préparer la démo", from: 10, to: 11.25 },
  { title: "Emails et relances", from: 11.25, to: 12 },
];
const CALENDAR_TIMING = [900, 650, 650, 650, 2600] as const;

const slotStyle = (from: number, to: number) => ({
  top: `${((from - DAY_START) / DAY_SPAN) * 100}%`,
  height: `${((to - from) / DAY_SPAN) * 100}%`,
});

const formatHour = (value: number) =>
  `${Math.floor(value)}:${String(Math.round((value % 1) * 60)).padStart(2, "0")}`;

export function CalendarVisual() {
  const { ref, playing, reduced } = usePlayback<HTMLDivElement>();
  const phase = usePhase(CALENDAR_TIMING, playing);
  const count = reduced ? PLANNED.length : Math.min(phase, PLANNED.length);

  return (
    <div ref={ref} aria-hidden className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold sm:text-sm">Mardi 14</span>
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-primary" /> Tâche
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-muted-foreground/40" />{" "}
            Réunion
          </span>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 gap-3 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.3fr)]">
        <div className="hidden flex-col gap-2 rounded-xl border border-border bg-muted/50 p-3 sm:flex">
          <span className="mb-0.5 text-xs font-semibold">À planifier</span>
          {PLANNED.map((task, index) => (
            <TaskRow key={task.title} label={task.title} done={index < count} />
          ))}
        </div>

        <div className="relative min-h-0 py-2">
          <div className="relative h-full">
            {HOURS.map((hour, index) => (
              <div
                key={hour}
                className="absolute inset-x-0 flex -translate-y-1/2 items-center gap-2"
                style={{ top: `${(index / DAY_SPAN) * 100}%` }}
              >
                <span className="w-7 shrink-0 text-[10px] tabular-nums text-muted-foreground">
                  {hour}h
                </span>
                <span className="h-px flex-1 bg-border" />
              </div>
            ))}

            <div className="absolute inset-y-0 left-9 right-0">
              {MEETINGS.map((meeting) => (
                <div
                  key={meeting.title}
                  className="absolute inset-x-0 p-px"
                  style={slotStyle(meeting.from, meeting.to)}
                >
                  <div className="flex h-full items-start rounded-md border border-border bg-muted px-2 py-1 text-[11px] font-medium text-muted-foreground">
                    <span className="truncate">{meeting.title}</span>
                  </div>
                </div>
              ))}

              <AnimatePresence>
                {PLANNED.slice(0, count).map((task) => (
                  <m.div
                    key={task.title}
                    className="absolute inset-x-0 p-px"
                    style={slotStyle(task.from, task.to)}
                    initial={{ opacity: 0, x: -14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3, ease: easeOut }}
                  >
                    <div className="flex h-full flex-col justify-start overflow-hidden rounded-md border-l-[3px] border-primary bg-primary/15 px-2 py-1 text-[11px]">
                      <span className="truncate font-medium text-foreground">
                        {task.title}
                      </span>
                      {task.to - task.from >= 1 && (
                        <span className="text-muted-foreground">
                          {formatHour(task.from)} – {formatHour(task.to)}
                        </span>
                      )}
                    </div>
                  </m.div>
                ))}
              </AnimatePresence>

              <div
                className="absolute inset-x-0 z-10 flex items-center"
                style={{ top: `${((10.6 - DAY_START) / DAY_SPAN) * 100}%` }}
              >
                <span className="-ml-1 size-2 rounded-full bg-red-500" />
                <span className="h-px flex-1 bg-red-500" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * Gratuit : ce qui est inclus, ce qui ne le sera jamais
 * ------------------------------------------------------------------------- */

const INCLUDED = ["Rollover", "Focus timer", "Todo + calendrier"];
const NEVER = ["Carte bancaire", "Publicités", "Paywall"];

const listVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.2 } },
};
const itemVariants: Variants = {
  hidden: { opacity: 0, y: 6 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: easeOut } },
};
const strikeVariants: Variants = {
  hidden: { scaleX: 0 },
  show: {
    scaleX: 1,
    transition: { duration: 0.35, delay: 0.25, ease: easeOut },
  },
};

export function FreeVisual() {
  const { ref, playing, reduced } = usePlayback<HTMLDivElement>(true);
  const state = playing || reduced ? "show" : "hidden";

  return (
    <m.div
      ref={ref}
      aria-hidden
      className="flex h-full flex-col justify-center gap-4 sm:gap-6"
      initial={reduced ? "show" : "hidden"}
      animate={state}
    >
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            Ton abonnement
          </p>
          <m.div
            className="mt-1 flex items-baseline gap-2"
            variants={{
              hidden: { opacity: 0, y: 8 },
              show: {
                opacity: 1,
                y: 0,
                transition: { duration: 0.35, ease: easeOut },
              },
            }}
          >
            <span className="text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl">
              0 €
            </span>
            <span className="text-sm text-muted-foreground">pour toujours</span>
          </m.div>
        </div>
        <m.span
          className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"
          variants={{
            hidden: { scale: 0.6, opacity: 0 },
            show: {
              scale: 1,
              opacity: 1,
              transition: { duration: 0.3, delay: 0.1, ease: easeOut },
            },
          }}
        >
          <Heart className="size-5 fill-current" />
        </m.span>
      </div>

      <div className="grid grid-cols-2 gap-3 border-t border-border pt-4 sm:pt-5">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold">Inclus</span>
          <m.ul className="flex flex-col gap-1.5" variants={listVariants}>
            {INCLUDED.map((label) => (
              <m.li
                key={label}
                variants={itemVariants}
                className="flex items-center gap-2 text-xs sm:text-[13px]"
              >
                <span className="grid size-4 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Check className="size-2.5" strokeWidth={3} />
                </span>
                <span className="truncate">{label}</span>
              </m.li>
            ))}
          </m.ul>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold">Jamais</span>
          <m.ul className="flex flex-col gap-1.5" variants={listVariants}>
            {NEVER.map((label) => (
              <m.li
                key={label}
                variants={itemVariants}
                className="flex items-center gap-2 text-xs text-muted-foreground sm:text-[13px]"
              >
                <span className="grid size-4 shrink-0 place-items-center rounded-full border border-border">
                  <X className="size-2.5" strokeWidth={3} />
                </span>
                <span className="relative truncate">
                  {label}
                  <m.span
                    variants={strikeVariants}
                    className="absolute inset-x-0 top-1/2 h-px origin-left bg-muted-foreground"
                  />
                </span>
              </m.li>
            ))}
          </m.ul>
        </div>
      </div>
    </m.div>
  );
}
