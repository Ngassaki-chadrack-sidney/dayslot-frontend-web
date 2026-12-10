import Image from "next/image";
import Link from "next/link";

import { Brand } from "@/components/brand";
import { ThemeSwitcher } from "@/components/theme-switcher";

import ogImage from "../../app/opengraph-image.png";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh w-full lg:grid-cols-[1.05fr_1fr]">
      <div className="relative flex min-h-svh flex-col bg-background">
        <header className="flex items-center justify-between px-6 pt-6 sm:px-10 sm:pt-8">
          <Brand />
          <ThemeSwitcher />
        </header>

        <div className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10">
          <div
            className="ds-rise-sm w-full max-w-sm"
            style={{ animationDelay: "120ms" }}
          >
            {children}
          </div>
        </div>

        <footer className="px-6 pb-6 text-center text-xs leading-relaxed text-muted-foreground sm:px-10">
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

      <aside className="relative hidden overflow-hidden lg:block">
        <Image
          src={ogImage}
          alt=""
          fill
          sizes="(min-width: 1024px) 50vw, 0px"
          className="object-cover"
          priority
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0A211D]/80 via-[#0A211D]/15 to-transparent"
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
