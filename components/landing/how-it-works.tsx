"use client";

import { Brain, CalendarClock, Timer } from "lucide-react";
import * as m from "motion/react-m";

import { t } from "@/lib/motion";

const steps = [
  {
    number: "01",
    icon: Brain,
    title: "Vide ta tête",
    text: "Déverse toutes tes tâches dans le Brain dump, sans dates ni décisions. C'est rangé, c'est sorti de ta tête.",
  },
  {
    number: "02",
    icon: CalendarClock,
    title: "Choisis ce qui rentre",
    text: "Glisse sur aujourd'hui seulement ce que la journée peut réellement porter. Le reste attend, sans culpabilité.",
  },
  {
    number: "03",
    icon: Timer,
    title: "Timeboxe et enchaîne",
    text: "Place chaque tâche à côté de tes événements, lance le timer et suis ta journée en un coup d'œil.",
  },
];

export function HowItWorks() {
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
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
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

      <div className="grid gap-4 sm:grid-cols-3">
        {steps.map((step, index) => (
          <m.div
            key={step.number}
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ ...t.slow, delay: index * 0.1 }}
            className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-border bg-card p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/5"
          >
            <span
              aria-hidden="true"
              className="absolute -right-3 -top-4 text-7xl font-semibold tracking-tight text-primary/[0.07] transition-colors group-hover:text-primary/[0.12]"
            >
              {step.number}
            </span>
            <span className="relative grid size-11 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <step.icon className="size-5" />
            </span>
            <div className="relative flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Étape {step.number}
              </span>
              <h3 className="text-lg font-semibold tracking-tight">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {step.text}
              </p>
            </div>
          </m.div>
        ))}
      </div>
    </section>
  );
}
