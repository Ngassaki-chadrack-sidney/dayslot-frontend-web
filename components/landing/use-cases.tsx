"use client";

import { Briefcase, GraduationCap, Laptop } from "lucide-react";
import * as m from "motion/react-m";

import { t } from "@/lib/motion";

const personas = [
  {
    icon: Briefcase,
    title: "Indépendants",
    text: "Enchaîne les clients et les admin sans égarer une seule tâche.",
    detail: "Clients, factures, relances — tout au même endroit.",
  },
  {
    icon: GraduationCap,
    title: "Étudiants",
    text: "Cours, devoirs, job à côté : une seule liste pour la semaine.",
    detail: "Les partiels approchent ? Le rollover suit le rythme.",
  },
  {
    icon: Laptop,
    title: "En télétravail",
    text: "Réunions le matin, deep work l'après-midi — le calendrier suit.",
    detail: "Timeboxe autour de tes events, sans collision.",
  },
];

export function UseCases() {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-20 lg:py-24">
      <m.div
        className="mb-12 flex flex-col items-start gap-4"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={t.slow}
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
          Pour qui ?
        </span>
        <h2 className="max-w-2xl text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl">
          Fait pour ta façon de vivre ta journée.
        </h2>
      </m.div>

      <div className="grid gap-4 sm:grid-cols-3">
        {personas.map((persona, index) => (
          <m.div
            key={persona.title}
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ ...t.slow, delay: index * 0.1 }}
            className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/5"
          >
            <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
              <persona.icon className="size-5" />
            </span>
            <div className="flex flex-col gap-2">
              <h3 className="text-base font-semibold tracking-tight">
                {persona.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {persona.text}
              </p>
            </div>
            <p className="mt-auto border-t border-border/60 pt-3 text-xs font-medium text-muted-foreground">
              {persona.detail}
            </p>
          </m.div>
        ))}
      </div>
    </section>
  );
}
