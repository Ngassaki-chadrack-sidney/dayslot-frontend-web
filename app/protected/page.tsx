import { redirect } from "next/navigation";
import { Suspense } from "react";

import { PlannerShell } from "@/components/planner/planner-shell";
import { toDateKey } from "@/components/planner/planner-data";
import { createClient } from "@/lib/supabase/server";

function displayName(email: string | undefined) {
  if (!email) {
    return "toi";
  }

  const name = email.split("@")[0];
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export default function ProtectedPage() {
  return (
    <Suspense fallback={<PlannerSkeleton />}>
      <PlannerPage />
    </Suspense>
  );
}

async function PlannerPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId =
    typeof data?.claims?.sub === "string" ? data.claims.sub : undefined;

  if (!userId) {
    redirect("/auth/login");
  }

  const email =
    typeof data?.claims?.email === "string" ? data.claims.email : undefined;

  return (
    <PlannerShell
      userId={userId}
      userName={displayName(email)}
      today={toDateKey(new Date())}
    />
  );
}

function PlannerSkeleton() {
  return (
    <div
      className="flex min-h-0 flex-1 animate-pulse motion-reduce:animate-none"
      role="status"
      aria-label="Chargement du planning"
    >
      <aside className="hidden w-60 shrink-0 flex-col gap-5 border-r border-border/60 bg-background/50 p-4 lg:flex xl:w-[248px]">
        <div className="space-y-2">
          <div className="h-2.5 w-16 rounded-full bg-muted" />
          <div className="h-5 w-28 rounded-md bg-muted" />
          <div className="h-3 w-40 rounded-full bg-muted/70" />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="h-3 w-24 rounded-full bg-muted" />
            <div className="h-4 w-6 rounded-full bg-muted" />
          </div>
          <div className="h-8 w-full rounded-lg bg-muted/70" />
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="flex items-center gap-2 py-1">
              <div className="size-4 rounded-full bg-muted" />
              <div className="h-3 flex-1 rounded-full bg-muted/80" />
            </div>
          ))}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-4 py-3 lg:px-5">
          <div className="space-y-2">
            <div className="h-5 w-28 rounded-md bg-muted" />
            <div className="h-3 w-40 rounded-full bg-muted/70" />
          </div>
          <div className="h-7 w-40 rounded-lg bg-muted/70" />
        </div>

        <div className="flex min-h-0 flex-1 gap-2.5 overflow-hidden p-4">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="flex w-[258px] shrink-0 flex-col gap-3 rounded-2xl border border-border/60 bg-card/55 p-3"
            >
              <div className="flex items-center justify-between">
                <div className="h-8 w-10 rounded-md bg-muted" />
                <div className="h-4 w-10 rounded-full bg-muted/70" />
              </div>
              <div className="h-1 rounded-full bg-muted/70" />
              {Array.from({ length: 3 }, (_, card) => (
                <div key={card} className="h-16 rounded-xl bg-muted/50" />
              ))}
            </div>
          ))}
        </div>
      </div>

      <aside className="hidden w-[316px] shrink-0 flex-col gap-3 border-l border-border/60 bg-background/50 p-4 xl:flex">
        <div className="h-4 w-20 rounded-full bg-muted" />
        <div className="h-5 w-32 rounded-md bg-muted" />
        <div className="mt-2 flex flex-col gap-4">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="h-10 rounded-lg bg-muted/40" />
          ))}
        </div>
      </aside>
    </div>
  );
}
