import { Suspense } from "react";

import { AuthButton } from "@/components/auth-button";
import { Brand } from "@/components/brand";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Providers } from "@/lib/supabase/providers";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Providers>
      <div className="flex h-svh flex-col overflow-hidden bg-background">
        <header className="z-40 shrink-0 border-b border-border/60 bg-background/80 backdrop-blur">
          <div className="flex h-14 w-full items-center justify-between px-4 lg:px-6">
            <div className="flex items-center gap-3">
              <Brand href="/protected" />
              <span className="hidden h-5 w-px bg-border sm:block" />
              <span className="hidden text-sm text-muted-foreground sm:block">
                Planner
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <ThemeSwitcher />
              <Suspense fallback={null}>
                <AuthButton />
              </Suspense>
            </div>
          </div>
        </header>
        <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {children}
        </main>
      </div>
    </Providers>
  );
}
