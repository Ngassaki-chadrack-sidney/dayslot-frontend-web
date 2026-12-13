import Link from "next/link";

import { Brand } from "@/components/brand";
import { AuthShowcase } from "@/components/auth/auth-showcase";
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

      <aside className="relative hidden h-full min-h-0 items-center justify-center overflow-hidden border-l border-border bg-muted/30 px-10 py-10 lg:flex xl:px-14">
        <AuthShowcase />
      </aside>
    </div>
  );
}
