import Link from "next/link";

import { Brand } from "@/components/brand";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { ScrollArea } from "@/components/ui/scroll-area";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid h-svh w-full overflow-hidden lg:grid-cols-[1.05fr_1fr]">
      <div className="relative flex h-full min-h-0 flex-col bg-background">
        <header className="flex shrink-0 items-center justify-between px-6 pt-6 sm:px-10 sm:pt-8">
          <Brand />
          <ThemeSwitcher />
        </header>

        <ScrollArea type="auto" className="min-h-0 flex-1">
          <div
            className="flex min-h-full items-center justify-center px-6 py-10 sm:px-10"
            style={{ display: "flex" }}
          >
            <div
              className="ds-rise-sm w-full max-w-sm"
              style={{ animationDelay: "120ms" }}
            >
              {children}
            </div>
          </div>
        </ScrollArea>

        <footer className="shrink-0 px-6 pb-6 text-center text-xs leading-relaxed text-muted-foreground sm:px-10">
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
      </div>

      <aside className="relative hidden h-full overflow-hidden bg-[#0A211D] lg:block">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(120%_120%_at_15%_10%,#0F9D8A_0%,rgba(15,157,138,0.25)_38%,rgba(10,33,29,0)_62%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#071814] via-[#0A211D]/30 to-transparent"
        />
        <div
          aria-hidden="true"
          className="ds-drift-a pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-[#0F9D8A]/25 blur-3xl"
        />
        <div className="absolute inset-x-0 bottom-0 p-10 xl:p-14">
          <p className="ds-rise max-w-md text-2xl font-semibold leading-snug tracking-tight text-white drop-shadow-sm">
            Planifie ta journée, pas seulement tes tâches.
          </p>
          <p
            className="ds-rise mt-3 max-w-md text-sm leading-relaxed text-white/70"
            style={{ animationDelay: "160ms" }}
          >
            Ta todo list et ton calendrier au même endroit, pour décider quoi
            faire maintenant.
          </p>
          <p
            className="ds-rise mt-6 text-xs text-white/40"
            style={{ animationDelay: "320ms" }}
          >
            © dayslot. Tous droits réservés.
          </p>
        </div>
      </aside>
    </div>
  );
}
