"use client";

import { ArrowRight, CheckCircle2, Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import * as m from "motion/react-m";

import { HeroDemo } from "@/components/landing/hero-demo";
import { Button } from "@/components/ui/button";
import { fadeUp, staggerContainer, t } from "@/lib/motion";

const DEMO_VIDEO_URL =
  "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

const calendars = [
  {
    name: "Google Calendar",
    src: "/calendar/google-calendar.png",
  },
  {
    name: "Apple Calendar",
    src: "/calendar/apple-calendar.png",
  },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 -z-10 h-80 w-[46rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="ds-drift-b pointer-events-none absolute -left-24 top-40 -z-10 size-72 rounded-full bg-[#2CC5B0]/10 blur-3xl"
      />

      <div className="relative mx-auto flex w-full max-w-6xl flex-col items-center px-5 pb-20 pt-16 lg:pb-28 lg:pt-24">
        <m.div
          className="flex max-w-3xl flex-col items-center gap-6 text-center"
          variants={staggerContainer(0.09, 0.05)}
          initial="hidden"
          animate="show"
        >
          <m.h1
            variants={fadeUp}
            className="text-balance text-4xl font-semibold leading-[1.04] tracking-tight sm:text-5xl lg:text-6xl"
          >
            Ta journée,{" "}
            <span className="bg-gradient-to-br from-primary to-[#2CC5B0] bg-clip-text font-serif italic text-transparent">
              claire
            </span>{" "}
            dès le matin.
          </m.h1>

          <m.p
            variants={fadeUp}
            className="max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg"
          >
            Ta todo list et ton calendrier, côte à côte, avec une méthode simple
            pour vider ta tête et choisir ce qui compte aujourd&apos;hui.
          </m.p>

          <m.div
            variants={fadeUp}
            className="flex flex-col gap-3 sm:flex-row"
          >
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

          <m.div
            variants={fadeUp}
            className="flex flex-col items-center gap-2.5"
          >
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              Synchronisé avec
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {calendars.map((calendar) => (
                <span
                  key={calendar.name}
                  title={calendar.name}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium shadow-sm shadow-black/5"
                >
                  <Image
                    src={calendar.src}
                    alt={calendar.name}
                    width={18}
                    height={18}
                    className="size-[18px] rounded-[5px]"
                  />
                  {calendar.name}
                </span>
              ))}
            </div>
          </m.div>

          <m.p
            variants={fadeUp}
            className="flex items-center gap-2 text-xs text-muted-foreground sm:text-sm"
          >
            <CheckCircle2 className="size-4 text-primary" />
            Aucune carte bancaire. Toutes les fonctionnalités sont gratuites.
          </m.p>
        </m.div>

        <m.div
          className="relative mt-12 w-full max-w-5xl lg:mt-16"
          initial={{ opacity: 0, y: 28, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ ...t.slow, delay: 0.2 }}
        >
          <div className="overflow-hidden rounded-[16px] border border-border/80 bg-card shadow-[0_1px_2px_rgba(30,24,18,0.06),0_16px_40px_rgba(30,24,18,0.10),0_44px_100px_rgba(30,24,18,0.12)]">
            <div className="relative flex h-10 items-center justify-center border-b border-border/70 bg-gradient-to-b from-card to-muted/40">
              <div className="absolute left-4 flex items-center gap-2">
                <span className="size-3 rounded-full bg-[#FF5F57] shadow-[inset_0_0_0_0.5px_rgba(0,0,0,0.12)]" />
                <span className="size-3 rounded-full bg-[#FEBC2E] shadow-[inset_0_0_0_0.5px_rgba(0,0,0,0.12)]" />
                <span className="size-3 rounded-full bg-[#28C840] shadow-[inset_0_0_0_0.5px_rgba(0,0,0,0.12)]" />
              </div>
              <span className="text-xs font-medium text-muted-foreground">
                dayslot
              </span>
              <a
                href={DEMO_VIDEO_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Voir la démo en vidéo"
                className="absolute right-3 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Play className="size-3 fill-current" />
                <span className="hidden sm:inline">Voir la démo</span>
              </a>
            </div>

            <div className="relative aspect-[4/3] w-full sm:aspect-[16/10] lg:aspect-[1.72]">
              <HeroDemo />
            </div>
          </div>
        </m.div>
      </div>
    </section>
  );
}
