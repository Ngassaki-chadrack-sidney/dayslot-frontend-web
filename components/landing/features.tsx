"use client";

import {
  CalendarDays,
  Heart,
  RotateCcw,
  Timer,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState, type ComponentType } from "react";
import {
  AnimatePresence,
  useMotionValueEvent,
  useScroll,
  useSpring,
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

type Step = {
  icon: LucideIcon;
  title: string;
  text: string;
  detail: string;
  Visual: ComponentType;
};

const steps: Step[] = [
  {
    icon: RotateCcw,
    title: "Rollover automatique",
    text: "Ce qui n'est pas fait part tout seul au lendemain. Zéro oubli, zéro culpabilité.",
    detail: "Tu fermes l'app, dayslot a déjà préparé demain.",
    Visual: RolloverVisual,
  },
  {
    icon: Timer,
    title: "Focus timer",
    text: "Un minuteur de concentration intégré au panneau timebox : lance, pause, remets à zéro.",
    detail: "25 minutes de focus, sans quitter ta journée.",
    Visual: TimerVisual,
  },
  {
    icon: CalendarDays,
    title: "Todo + calendrier",
    text: "Tes tâches et tes événements côte à côte, enfin au même endroit.",
    detail: "Tes réunions bloquent le créneau, ta liste occupe le reste.",
    Visual: CalendarVisual,
  },
  {
    icon: Heart,
    title: "Gratuit pour toujours",
    text: "Toutes les fonctionnalités sont gratuites. Sans carte bancaire, sans pub.",
    detail: "Ouvre, planifie, ferme. C'est tout.",
    Visual: FreeVisual,
  },
];

const visualVariants: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    y: direction * 32,
    filter: "blur(6px)",
  }),
  center: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: (direction: number) => ({
    opacity: 0,
    y: direction * -32,
    filter: "blur(6px)",
  }),
};

const pad = (value: number) => String(value).padStart(2, "0");

export function Features() {
  const [{ active, direction }, setState] = useState({
    active: 0,
    direction: 1,
  });
  const stepsRef = useRef<HTMLDivElement>(null);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);

  // 0 = première étape centrée, 1 = dernière étape centrée (chaque étape fait 100svh en lg)
  const { scrollYProgress } = useScroll({
    target: stepsRef,
    offset: ["start start", "end end"],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  useMotionValueEvent(scrollYProgress, "change", (value) => {
    const next = Math.round(value * (steps.length - 1));
    setState((prev) =>
      prev.active === next
        ? prev
        : { active: next, direction: next > prev.active ? 1 : -1 },
    );
  });

  const scrollToStep = (index: number) => {
    stepRefs.current[index]?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  const {
    Visual: ActiveVisual,
    icon: ActiveIcon,
    title: activeTitle,
  } = steps[active];

  return (
    <section
      id="fonctionnalites"
      className="border-y border-border/60 bg-muted/30"
    >
      <div className="mx-auto w-full max-w-6xl px-5 py-20 lg:py-24">
        <m.div
          className="mb-12 flex flex-col items-start gap-4 lg:mb-4"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={t.slow}
        >
          <span className="inline-flex items-center rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            Fonctionnalités
          </span>
          <h2 className="max-w-2xl text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl">
            Tout ce qu&apos;il faut. Rien de plus.
          </h2>
        </m.div>

        <div className="grid gap-16 lg:grid-cols-2 lg:gap-16">
          {/* Colonne sticky : même hauteur que le viewport, visuel centré verticalement */}
          <div className="hidden lg:block">
            <div className="sticky top-0 flex h-svh items-center justify-center">
              <div className="relative w-full max-w-[560px]">
                <div className="flex aspect-[4/3] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xl shadow-black/5">
                  <div className="flex items-center gap-3 border-b border-border/70 px-4 py-3">
                    <div className="flex gap-1.5" aria-hidden>
                      {[0, 1, 2].map((dot) => (
                        <span
                          key={dot}
                          className="size-2.5 rounded-full bg-border"
                        />
                      ))}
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
                        {activeTitle}
                      </m.span>
                    </AnimatePresence>
                  </div>

                  <div className="relative flex-1">
                    <AnimatePresence initial={false} custom={direction}>
                      <m.div
                        key={active}
                        custom={direction}
                        variants={visualVariants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={t.base}
                        className="absolute inset-0 p-6"
                      >
                        <ActiveVisual />
                      </m.div>
                    </AnimatePresence>
                  </div>
                </div>

                {/* Hors flux : n'influence pas le centrage du visuel */}
                <div className="absolute inset-x-0 top-full mt-5 flex items-center gap-4">
                  <span className="text-xs font-medium tabular-nums text-muted-foreground">
                    {pad(active + 1)} / {pad(steps.length)}
                  </span>
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-border">
                    <m.div
                      className="h-full origin-left rounded-full bg-primary"
                      style={{ scaleX: progress }}
                    />
                  </div>
                  <div className="flex items-center">
                    {steps.map((step, index) => (
                      <button
                        key={step.title}
                        type="button"
                        onClick={() => scrollToStep(index)}
                        aria-label={`Aller à l'étape ${index + 1} : ${step.title}`}
                        aria-current={active === index ? "step" : undefined}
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
            </div>
          </div>

          {/* Chaque étape fait 100svh en lg : son centre coïncide avec celui du visuel sticky, y compris la dernière */}
          <div ref={stepsRef} className="flex flex-col gap-16 lg:gap-0">
            {steps.map((step, index) => {
              const isActive = active === index;
              return (
                <div
                  key={step.title}
                  ref={(element) => {
                    stepRefs.current[index] = element;
                  }}
                  className="lg:flex lg:min-h-svh lg:items-center"
                >
                  <div
                    className={cn(
                      "flex w-full flex-col gap-4 transition-[opacity,transform,border-color] duration-500 ease-out lg:border-l-2 lg:pl-8",
                      isActive
                        ? "lg:border-primary lg:opacity-100"
                        : "lg:translate-x-1 lg:border-border lg:opacity-40",
                    )}
                  >
                    <span className="inline-flex items-center gap-2 text-sm font-medium text-primary">
                      <step.icon className="size-4" />
                      Étape {pad(index + 1)}
                    </span>
                    <div className="flex flex-col gap-2">
                      <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">
                        {step.title}
                      </h3>
                      <p className="max-w-md text-base leading-relaxed text-muted-foreground">
                        {step.text}
                      </p>
                      <p className="max-w-md text-sm font-medium text-foreground/80">
                        {step.detail}
                      </p>
                    </div>

                    <div className="relative mt-2 aspect-[5/4] overflow-hidden rounded-2xl border border-border bg-card shadow-lg shadow-black/5 sm:aspect-[4/3] lg:hidden">
                      <div className="absolute inset-0 p-4 sm:p-6">
                        <step.Visual />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
