"use client";

import Image from "next/image";
import Link from "next/link";
import { Newsreader } from "next/font/google";
import * as m from "motion/react-m";

import { DemoVideoButton, HeroVideo } from "@/components/landing/hero-video";
import { Button } from "@/components/ui/button";
import { fadeUp, staggerContainer, t } from "@/lib/motion";

const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

// Boucle muette de l'app (screen recording 16:10, 10 à 20 s, sans son)
const HERO_LOOP = {
  sources: { webm: "/videos/hero-loop.webm", mp4: "/videos/hero-loop.mp4" },
  poster: "/videos/hero-poster.jpg",
};

// Vidéo complète avec voix, ouverte dans la modale « Voir la démo »
const DEMO_VIDEO = {
  sources: { mp4: "/videos/demo.mp4" },
  poster: "/videos/demo-poster.jpg",
};

const calendars = [
  { name: "Google Calendar", src: "/calendar/google-calendar.png" },
  { name: "Apple Calendar", src: "/calendar/apple-calendar.png" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="relative mx-auto flex w-full max-w-6xl flex-col items-center px-5 pb-20 pt-16 lg:pb-28 lg:pt-24">
        <m.div
          className="flex max-w-5xl flex-col items-center gap-7 text-center"
          variants={staggerContainer(0.09, 0.05)}
          initial="hidden"
          animate="show"
        >
          <m.h1
            variants={fadeUp}
            // className={`${newsreader.className} text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl`}
            className="text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl"
          >
            <span className="block">Le planner des gens qui ont</span>
            <em className="block">“&nbsp;mille choses en tête&nbsp;”</em>
          </m.h1>

          <m.p
            variants={fadeUp}
            className="max-w-2xl text-pretty text-lg leading-loose text-muted-foreground sm:text-xl sm:leading-loose"
          >
            Ta todo list et ton calendrier, côte à côte, avec une méthode simple{" "}
            <Link
              href="#methode"
              className="whitespace-nowrap rounded-md bg-[#FDE6AF] px-2 py-1 text-neutral-900 transition-colors hover:bg-[#FBDC8E]"
            >
              <span className="underline decoration-neutral-900/40 decoration-2 underline-offset-4">
                pour vider ta tête
              </span>{" "}
              →
            </Link>{" "}
            et choisir ce qui compte aujourd&apos;hui.
          </m.p>

          <m.div variants={fadeUp}>
            <Button asChild size="default">
              <Link href="/auth/sign-up">Utiliser gratuitement</Link>
            </Button>
          </m.div>

          <m.div
            variants={fadeUp}
            className="-mt-2 flex items-center gap-3 text-sm font-medium text-muted-foreground"
          >
            <span className="mr-2">Synchronisé avec</span>
            {calendars.map((calendar) => (
              <span
                key={calendar.name}
                title={calendar.name}
                className="grid size-9 place-items-center rounded-lg border border-border/60 bg-card shadow-sm shadow-black/5"
              >
                <Image
                  src={calendar.src}
                  alt={calendar.name}
                  width={24}
                  height={24}
                  className="size-6"
                />
              </span>
            ))}
          </m.div>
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
                <span className="size-3 rounded-full bg-[#FF5F57]" />
                <span className="size-3 rounded-full bg-[#FEBC2E]" />
                <span className="size-3 rounded-full bg-[#28C840]" />
              </div>
              <span className="text-xs font-medium text-muted-foreground">
                dayslot
              </span>
              <DemoVideoButton
                sources={DEMO_VIDEO.sources}
                poster={DEMO_VIDEO.poster}
                className="absolute right-3"
              />
            </div>

            <div className="relative aspect-[16/10] w-full">
              <HeroVideo
                sources={HERO_LOOP.sources}
                poster={HERO_LOOP.poster}
                label="Aperçu de dayslot : Brain dump, journée et timebox côte à côte"
              />
            </div>
          </div>
        </m.div>
      </div>
    </section>
  );
}
