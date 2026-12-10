"use client";

import { CalendarDays, Heart, RotateCcw, Timer } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";

import {
  CalendarVisual,
  FreeVisual,
  RolloverVisual,
  TimerVisual,
} from "@/components/landing/feature-visuals";
import { cn } from "@/lib/utils";
import { t } from "@/lib/motion";

const steps = [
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

export function Features() {
  const [active, setActive] = useState(0);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const index = Number((entry.target as HTMLElement).dataset.step);
            if (!Number.isNaN(index)) setActive(index);
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 },
    );

    stepRefs.current.forEach((element) => {
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, []);

  const scrollToStep = (index: number) => {
    stepRefs.current[index]?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  const ActiveVisual = steps[active].Visual;

  return (
    <section
      id="fonctionnalites"
      className="border-y border-border/60 bg-muted/30"
    >
      <div className="mx-auto w-full max-w-6xl px-5 py-20 lg:py-24">
        <m.div
          className="mb-12 flex flex-col items-start gap-4"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={t.slow}
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            Fonctionnalités
          </span>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="max-w-2xl text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl">
              Tout ce qu&apos;il faut. Rien de plus.
            </h2>
          </div>
        </m.div>

        <div className="grid gap-14 lg:grid-cols-2 lg:gap-16">
          <div className="hidden lg:block">
            <div className="sticky top-0 flex h-svh flex-col items-center justify-center gap-5 py-10">
              <div className="relative aspect-[4/3] w-full max-w-[560px] overflow-hidden rounded-2xl border border-border bg-card shadow-xl shadow-black/5">
                <AnimatePresence mode="wait">
                  <m.div
                    key={active}
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.98 }}
                    transition={t.base}
                    className="absolute inset-0 p-6"
                  >
                    <ActiveVisual />
                  </m.div>
                </AnimatePresence>
              </div>

              <div className="flex flex-col items-center gap-3">
                <p className="text-sm font-medium text-muted-foreground">
                  {steps[active].title}
                </p>
                <div className="flex items-center gap-2">
                  {steps.map((step, index) => (
                    <button
                      key={step.title}
                      type="button"
                      onClick={() => scrollToStep(index)}
                      aria-label={`Aller à l'étape ${index + 1} : ${step.title}`}
                      aria-current={active === index}
                      className={cn(
                        "h-2 rounded-full transition-all duration-300",
                        active === index
                          ? "w-6 bg-primary"
                          : "w-2 bg-border hover:bg-muted-foreground/40",
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-20 lg:gap-32 lg:py-6">
            {steps.map((step, index) => (
              <m.div
                key={step.title}
                ref={(element) => {
                  stepRefs.current[index] = element;
                }}
                data-step={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={t.slow}
              >
                <div
                  className={cn(
                    "flex flex-col gap-4 transition-opacity duration-300 lg:opacity-40",
                    active === index && "lg:opacity-100",
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                      <step.icon className="size-5" />
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Étape {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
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

                  <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-card p-5 lg:hidden">
                    <step.Visual />
                  </div>
                </div>
              </m.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
