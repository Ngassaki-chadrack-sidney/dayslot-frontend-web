import {
  ArrowRight,
  Brain,
  CalendarClock,
  CheckCircle2,
  Circle,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { Brand } from "@/components/brand";
import {
  LandingNavActions,
  LandingNavActionsFallback,
} from "@/components/landing-nav-actions";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Button } from "@/components/ui/button";

const features = [
  {
    icon: Brain,
    title: "Brain dump",
    text: "Déverse tout ce que tu as en tête dans un seul endroit, sans réfléchir.",
  },
  {
    icon: CalendarClock,
    title: "Planifie par jour",
    text: "Choisis ce qui rentre aujourd'hui et donne à chaque tâche un créneau.",
  },
  {
    icon: RotateCcw,
    title: "Rien ne se perd",
    text: "Les tâches non terminées roulent automatiquement vers le lendemain.",
  },
];

const previewTasks = [
  { title: "Répondre aux emails", meta: "15 min", done: true },
  { title: "Préparer la démo produit", meta: "45 min" },
  { title: "Séance de sport", meta: "30 min" },
];

export default function Home() {
  return (
    <main className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5">
          <Brand />
          <div className="flex items-center gap-1.5">
            <ThemeSwitcher />
            <Suspense fallback={<LandingNavActionsFallback />}>
              <LandingNavActions />
            </Suspense>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.035] dark:opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            maskImage:
              "radial-gradient(ellipse 70% 60% at 50% 0%, black, transparent)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
        />

        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 px-5 pb-20 pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pb-28 lg:pt-24">
          <div className="flex flex-col items-start gap-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
              <span className="size-1.5 rounded-full bg-primary" />
              Todo list + calendrier, enfin réunis
            </span>
            <h1 className="max-w-xl text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
              Ta journée, claire dès le matin.
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
              dayslot t&apos;aide à vider ta tête, choisir ce qui compte
              aujourd&apos;hui et le placer dans ton agenda. Simple, gratuit,
              sans friction.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="h-11 px-6 text-sm font-semibold"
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
                className="h-11 px-6 text-sm font-medium"
              >
                <Link href="/auth/login">J&apos;ai déjà un compte</Link>
              </Button>
            </div>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCircle2 className="size-4 text-primary" />
              Aucune carte bancaire. Toutes les fonctionnalités sont gratuites.
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div
              aria-hidden="true"
              className="absolute -inset-3 rounded-[1.75rem] bg-gradient-to-br from-primary/25 via-primary/5 to-transparent blur-2xl"
            />
            <div className="relative rounded-2xl border border-border bg-card p-4 shadow-xl shadow-black/5">
              <div className="flex items-center justify-between px-1 pb-3">
                <div className="flex flex-col">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Aujourd&apos;hui
                  </span>
                  <span className="text-lg font-semibold tracking-tight">
                    Ma journée
                  </span>
                </div>
                <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                  1 h 30
                </span>
              </div>

              <ul className="flex flex-col gap-2">
                {previewTasks.map((task) => (
                  <li
                    key={task.title}
                    className="flex items-center gap-3 rounded-xl border border-border/70 bg-background/60 px-3 py-3"
                  >
                    {task.done ? (
                      <CheckCircle2 className="size-5 shrink-0 text-primary" />
                    ) : (
                      <Circle className="size-5 shrink-0 text-muted-foreground/50" />
                    )}
                    <span
                      className={
                        task.done
                          ? "flex-1 text-sm text-muted-foreground line-through"
                          : "flex-1 text-sm font-medium"
                      }
                    >
                      {task.title}
                    </span>
                    <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {task.meta}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-border px-3 py-2.5 text-sm text-muted-foreground">
                <span className="text-base leading-none">+</span>
                Ajouter une tâche
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 pb-24">
        <div className="grid gap-4 sm:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                <feature.icon className="size-5" />
              </span>
              <h2 className="text-sm font-semibold">{feature.title}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {feature.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-auto border-t border-border/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-5 py-6 text-sm text-muted-foreground sm:flex-row">
          <span>© dayslot</span>
          <nav className="flex items-center gap-4">
            <Link
              href="/privacy"
              className="transition-colors hover:text-foreground"
            >
              Confidentialité
            </Link>
            <Link
              href="/terms"
              className="transition-colors hover:text-foreground"
            >
              Conditions
            </Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}
