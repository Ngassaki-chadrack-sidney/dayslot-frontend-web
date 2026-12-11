import Link from "next/link";
import { Suspense } from "react";

import { Brand } from "@/components/brand";
import { Features } from "@/components/landing/features";
import { FinalCta } from "@/components/landing/final-cta";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { UseCases } from "@/components/landing/use-cases";
import {
  LandingNavActions,
  LandingNavActionsFallback,
} from "@/components/landing-nav-actions";
import { ThemeSwitcher } from "@/components/theme-switcher";

const navLinks = [
  { href: "#methode", label: "Méthode" },
  { href: "#fonctionnalites", label: "Fonctionnalités" },
  { href: "/terms", label: "Conditions" },
];

export default function Home() {
  return (
    <main className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-8">
            <Brand />
            <nav className="hidden items-center gap-1 md:flex">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-1.5">
            <ThemeSwitcher />
            <Suspense fallback={<LandingNavActionsFallback />}>
              <LandingNavActions />
            </Suspense>
          </div>
        </div>
      </header>

      <Hero />
      <HowItWorks />
      <Features />
      <UseCases />
      <FinalCta />

      <footer className="mt-auto border-t border-border/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-muted-foreground sm:flex-row">
          <div className="flex items-center gap-3">
            <Brand href="/" textClassName="text-sm" />
            <span className="text-border">|</span>
            <span>© dayslot</span>
          </div>
          <nav className="flex items-center gap-5">
            <Link
              href="#methode"
              className="transition-colors hover:text-foreground"
            >
              Méthode
            </Link>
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
