"use client";

import { CheckCircle2, Circle } from "lucide-react";
import { useEffect } from "react";
import {
  animate,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import * as m from "motion/react-m";

import { t } from "@/lib/motion";

export function RolloverVisual() {
  const days = [
    { label: "Lun", sub: "" },
    { label: "Mar", sub: "aujourd'hui" },
    { label: "Mer", sub: "demain" },
  ];

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="grid grid-cols-3">
        {days.map((day, index) => (
          <div key={day.label} className="px-1 text-center">
            <span
              className={
                index === 1
                  ? "text-xs font-semibold text-primary"
                  : "text-xs font-semibold text-muted-foreground"
              }
            >
              {day.label}
            </span>
            <span className="mt-0.5 block truncate text-[10px] text-muted-foreground/70">
              {day.sub}
            </span>
          </div>
        ))}
      </div>

      <div className="relative grid flex-1 grid-cols-3 overflow-hidden rounded-xl border border-border/70 bg-background/60">
        <div className="border-r border-border/60 bg-background/40" />
        <div className="border-r border-border/60 bg-primary/5" />
        <div className="bg-background/40" />

        <m.div
          className="absolute left-1/3 top-1/2 w-1/3 px-1.5"
          animate={{
            x: ["0%", "0%", "100%", "100%", "100%"],
            y: "-50%",
            opacity: [0, 1, 1, 1, 0],
          }}
          transition={{
            duration: 5.5,
            times: [0, 0.1, 0.4, 0.8, 0.95],
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <div className="truncate rounded-lg border border-primary/40 bg-card px-2.5 py-2 text-[11px] font-medium shadow-lg shadow-black/5">
            Appeler le dentiste
          </div>
        </m.div>

        <m.div
          className="absolute bottom-2 left-[calc(33.333%+0.375rem)] w-[calc(33.333%-0.75rem)] rounded-md bg-primary/10 py-1 text-center text-[10px] font-semibold text-primary"
          animate={{ opacity: [0, 0, 1, 1, 0] }}
          transition={{
            duration: 5.5,
            times: [0, 0.35, 0.45, 0.8, 0.95],
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          déplacé ✓
        </m.div>
      </div>

      <p className="text-center text-[11px] text-muted-foreground">
        La tâche glisse d&apos;aujourd&apos;hui à demain, toute seule.
      </p>
    </div>
  );
}

export function TimerVisual() {
  const reduce = useReducedMotion();
  const progress = useMotionValue(reduce ? 1 : 0);

  useEffect(() => {
    if (reduce) return;
    const controls = animate(progress, 1, {
      duration: 16,
      ease: "linear",
      repeat: Infinity,
      repeatDelay: 1.4,
    });
    return () => controls.stop();
  }, [progress, reduce]);

  const seconds = useTransform(progress, (value) => Math.round(value * 1500));
  const label = useTransform(seconds, (value) => {
    const mins = String(Math.floor(value / 60)).padStart(2, "0");
    const secs = String(value % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  });

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = useTransform(
    progress,
    (value) => circumference * (1 - value),
  );

  return (
    <div className="flex h-full flex-col items-center justify-center gap-6">
      <div className="relative">
        <svg
          width="150"
          height="150"
          viewBox="0 0 150 150"
          className="-rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            strokeWidth="9"
            className="stroke-muted"
          />
          <m.circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            strokeWidth="9"
            strokeLinecap="round"
            className="stroke-primary"
            style={{
              strokeDasharray: circumference,
              strokeDashoffset: strokeOffset,
            }}
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <m.span className="text-3xl font-semibold tabular-nums tracking-tight">
            {label}
          </m.span>
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
        <m.span
          className="size-1.5 rounded-full bg-primary"
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
        />
        En cours — Séance de sport
      </div>
    </div>
  );
}

export function CalendarVisual() {
  const events = [
    { time: "09:00", label: "Réunion produit", task: false },
    { time: "12:30", label: "Déjeuner", task: false },
    { time: "14:00", label: "Préparer la démo", task: true },
  ];

  return (
    <div className="flex h-full gap-3">
      <div className="flex w-[40%] flex-col gap-2 rounded-xl border border-border/70 bg-background/60 p-3">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          Ma journée
        </span>
        <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-card px-2 py-1.5">
          <CheckCircle2 className="size-3.5 shrink-0 text-primary" />
          <span className="truncate text-[10px] text-muted-foreground line-through">
            Emails
          </span>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-primary/40 bg-card px-2 py-1.5 shadow-sm">
          <Circle className="size-3.5 shrink-0 text-primary" />
          <span className="truncate text-[10px] font-medium">Démo produit</span>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-card px-2 py-1.5">
          <Circle className="size-3.5 shrink-0 text-muted-foreground/50" />
          <span className="truncate text-[10px]">Sport</span>
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden rounded-xl border border-border/70 bg-background/60 p-3">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          Calendrier
        </span>
        <div className="mt-2 flex flex-col gap-2">
          {events.map((event, index) => (
            <m.div
              key={event.time}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ ...t.base, delay: 0.15 + index * 0.15 }}
              className={
                event.task
                  ? "rounded-md border border-primary/40 bg-primary/10 px-2 py-1.5"
                  : "rounded-md bg-muted px-2 py-1.5"
              }
            >
              <span className="block text-[9px] font-semibold text-muted-foreground">
                {event.time}
              </span>
              <span
                className={
                  event.task
                    ? "block truncate text-[10px] font-medium text-primary"
                    : "block truncate text-[10px] font-medium"
                }
              >
                {event.label}
              </span>
            </m.div>
          ))}
        </div>

        <div className="absolute inset-x-2 bottom-3 flex items-center gap-1.5">
          <m.span
            className="size-1.5 rounded-full bg-destructive"
            animate={{ opacity: [1, 0.25, 1] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          />
          <span className="h-px flex-1 bg-destructive/50" />
          <span className="text-[9px] font-semibold text-destructive">
            maintenant
          </span>
        </div>
      </div>
    </div>
  );
}

export function FreeVisual() {
  const perks = [
    "Toutes les fonctionnalités",
    "Sans carte bancaire",
    "Sans publicité",
  ];

  return (
    <div className="flex h-full items-center justify-center">
      <div className="w-full max-w-[260px] rounded-2xl border border-border/70 bg-background/70 p-6 text-center shadow-xl shadow-black/5">
        <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary">
          Gratuit
        </span>
        <div className="mt-4 text-5xl font-semibold tracking-tight">0 €</div>
        <p className="mt-1 text-xs text-muted-foreground">pour toujours</p>
        <ul className="mt-5 flex flex-col gap-2.5">
          {perks.map((perk, index) => (
            <m.li
              key={perk}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ ...t.base, delay: 0.25 + index * 0.15 }}
              className="flex items-center gap-2 text-left text-xs font-medium"
            >
              <CheckCircle2 className="size-4 shrink-0 text-primary" />
              {perk}
            </m.li>
          ))}
        </ul>
      </div>
    </div>
  );
}
