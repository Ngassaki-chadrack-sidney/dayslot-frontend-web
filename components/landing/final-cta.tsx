"use client";

import { ArrowRight, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import * as m from "motion/react-m";

import { Button } from "@/components/ui/button";
import { t } from "@/lib/motion";

export function FinalCta() {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 pb-24">
      <m.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={t.slow}
        className="relative overflow-hidden rounded-3xl bg-[#0A211D] px-6 py-16 text-center text-white sm:px-10 lg:py-20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
            backgroundSize: "44px 44px",
            maskImage:
              "radial-gradient(ellipse 80% 70% at 50% 50%, black, transparent)",
          }}
        />
        <div
          aria-hidden="true"
          className="ds-drift-a pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-[#0F9D8A]/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="ds-drift-b pointer-events-none absolute -bottom-28 -left-16 size-80 rounded-full bg-[#067647]/40 blur-3xl"
        />

        <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-6">
          <h2 className="text-3xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
            Efface ta tête. Planifie ta journée.
          </h2>
          <p className="text-base text-white/70 sm:text-lg">
            Demain portera le reste.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/auth/sign-up">
                Commencer gratuitement
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/auth/login" className="text-black dark:text-white">
                J&apos;ai déjà un compte
              </Link>
            </Button>
          </div>

          <p className="flex items-center gap-2 text-sm text-white">
            <CheckCircle2 className="size-4 text-[#2CC5B0]" />
            Gratuit · Sans carte bancaire · Prêt en 30 secondes
          </p>
        </div>
      </m.div>
    </section>
  );
}
