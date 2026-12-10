import { Brain, CalendarClock, CheckCircle2, Timer } from "lucide-react";
import Link from "next/link";

import { Brand, BrandMark } from "@/components/brand";
import { ThemeSwitcher } from "@/components/theme-switcher";

const highlights = [
  {
    icon: Brain,
    title: "Vide ta tête",
    text: "Capture tout dans le Brain dump, trie plus tard.",
  },
  {
    icon: CalendarClock,
    title: "Planifie ta journée",
    text: "Glisse ce qui compte sur aujourd'hui, un jour à la fois.",
  },
  {
    icon: Timer,
    title: "Reste dans le flow",
    text: "Timeboxe tes tâches et lance un timer quand tu t'y mets.",
  },
];

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh w-full lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-[#0A211D] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
        <div
          aria-hidden="true"
          className="ds-drift-a pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-[#0F9D8A]/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="ds-drift-b pointer-events-none absolute -bottom-32 -left-16 size-96 rounded-full bg-[#067647]/30 blur-3xl"
        />

        <div className="ds-rise relative">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <BrandMark />
            <span className="text-lg font-semibold tracking-tight">
              dayslot
            </span>
          </Link>
        </div>

        <div className="relative flex flex-col gap-8">
          <div className="flex flex-col gap-4">
            <span
              className="ds-rise inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/80"
              style={{ animationDelay: "120ms" }}
            >
              <CheckCircle2 className="size-3.5 text-[#2CC5B0]" />
              Simple par défaut. Puissant quand tu veux.
            </span>
            <h1
              className="ds-rise max-w-md text-3xl font-semibold leading-tight tracking-tight xl:text-4xl"
              style={{ animationDelay: "200ms" }}
            >
              Planifie ta journée, pas seulement tes tâches.
            </h1>
            <p
              className="ds-rise max-w-md text-sm leading-relaxed text-white/70"
              style={{ animationDelay: "280ms" }}
            >
              dayslot réunit ta todo list et ton calendrier au même endroit pour
              t&apos;aider à décider quoi faire maintenant.
            </p>
          </div>

          <ul className="flex flex-col gap-4">
            {highlights.map((item, index) => (
              <li
                key={item.title}
                className="ds-rise flex items-start gap-3"
                style={{ animationDelay: `${360 + index * 80}ms` }}
              >
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/5 text-[#2CC5B0]">
                  <item.icon className="size-4" strokeWidth={2} />
                </span>
                <div className="flex flex-col">
                  <span className="text-sm font-medium">{item.title}</span>
                  <span className="text-sm text-white/60">{item.text}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p
          className="ds-rise relative text-xs text-white/40"
          style={{ animationDelay: "640ms" }}
        >
          © dayslot. Tous droits réservés.
        </p>
      </aside>

      <main className="relative flex min-h-svh flex-col bg-background">
        <div className="absolute right-4 top-4 z-10 hidden lg:block">
          <ThemeSwitcher />
        </div>

        <header className="flex items-center justify-between p-6 lg:hidden">
          <Brand />
          <ThemeSwitcher />
        </header>

        <div className="flex flex-1 items-center justify-center px-6 py-8 sm:px-10">
          <div
            className="ds-rise-sm w-full max-w-sm"
            style={{ animationDelay: "160ms" }}
          >
            {children}
          </div>
        </div>

        <footer className="px-6 pb-6 text-center text-xs text-muted-foreground">
          En continuant, tu acceptes nos{" "}
          <Link
            href="/terms"
            className="underline underline-offset-4 hover:text-foreground"
          >
            conditions
          </Link>{" "}
          et notre{" "}
          <Link
            href="/privacy"
            className="underline underline-offset-4 hover:text-foreground"
          >
            politique de confidentialité
          </Link>
          .
        </footer>
      </main>
    </div>
  );
}
