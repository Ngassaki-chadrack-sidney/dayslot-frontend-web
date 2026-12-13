"use client";

import {
  CalendarDays,
  Heart,
  RotateCcw,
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
  CalendarVisual,
  FreeVisual,
  RolloverVisual,
  TimerVisual,
} from "@/components/landing/feature-visuals";
import { cn } from "@/lib/utils";
import { t } from "@/lib/motion";

type Slide = {
  icon: LucideIcon;
  title: string;
  /** Durée d'affichage (ms) : un cycle complet de l'animation + une marge. */
  duration: number;
  Visual: ComponentType;
};

const SLIDES: Slide[] = [
  {
    icon: RotateCcw,
    title: "Rollover automatique",
    duration: 6900,
    Visual: RolloverVisual,
  },
  {
    icon: Timer,
    title: "Focus timer",
    duration: 8600,
    Visual: TimerVisual,
  },
  {
    icon: CalendarDays,
    title: "Todo + calendrier",
    duration: 5850,
    Visual: CalendarVisual,
  },
  {
    icon: Heart,
    title: "Gratuit pour toujours",
    duration: 4800,
    Visual: FreeVisual,
  },
];

const visualVariants: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    y: direction * 24,
    filter: "blur(6px)",
  }),
  center: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: (direction: number) => ({
    opacity: 0,
    y: direction * -24,
    filter: "blur(6px)",
  }),
};

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * Panneau de droite des pages d'authentification : même fenêtre « app » et mêmes
 * visuels animés que la landing, qui défilent automatiquement.
 * Pause hors écran, et pas de défilement auto avec `prefers-reduced-motion`.
 */
export function AuthShowcase() {
  const [{ active, direction }, setState] = useState({
    active: 0,
    direction: 1,
  });
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const reduced = useReducedMotion() ?? false;
  const autoplay = inView && !reduced;

  useEffect(() => {
    if (!autoplay) return;
    const id = window.setTimeout(
      () => setState({ active: (active + 1) % SLIDES.length, direction: 1 }),
      SLIDES[active].duration,
    );
    return () => window.clearTimeout(id);
  }, [active, autoplay]);

  const { Visual, icon: Icon, title, duration } = SLIDES[active];

  return (
    <div
      ref={ref}
      className="ds-rise flex max-h-full min-h-0 w-full max-w-[560px] flex-col gap-5"
      style={{ animationDelay: "80ms" }}
    >
      <div className="flex aspect-[4/3] min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xl shadow-black/5">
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
              <Icon className="size-3.5" />
              {title}
            </m.span>
          </AnimatePresence>
        </div>

        <div className="relative min-h-0 flex-1">
          <AnimatePresence initial={false} custom={direction}>
            <m.div
              key={active}
              custom={direction}
              variants={visualVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={t.base}
              className="absolute inset-0 p-5 xl:p-6"
            >
              <Visual />
            </m.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-4">
        <span className="text-xs font-medium tabular-nums text-muted-foreground">
          {pad(active + 1)} / {pad(SLIDES.length)}
        </span>
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-border">
          <m.div
            key={`${active}-${autoplay}`}
            className="h-full origin-left rounded-full bg-primary"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: autoplay ? 1 : 0 }}
            transition={
              autoplay
                ? { duration: duration / 1000, ease: "linear" }
                : { duration: 0 }
            }
          />
        </div>
        <div className="flex items-center">
          {SLIDES.map((slide, index) => (
            <button
              key={slide.title}
              type="button"
              onClick={() =>
                setState({
                  active: index,
                  direction: index > active ? 1 : -1,
                })
              }
              aria-label={`Voir : ${slide.title}`}
              aria-current={active === index ? "true" : undefined}
              className="group grid h-8 place-items-center px-1 focus-visible:outline-none"
            >
              <span
                className={cn(
                  "block h-2 rounded-full transition-all duration-300 group-focus-visible:ring-2 group-focus-visible:ring-primary/50",
                  active === index
                    ? "w-6 bg-primary"
                    : "w-2 bg-border group-hover:bg-muted-foreground/40",
                )}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
