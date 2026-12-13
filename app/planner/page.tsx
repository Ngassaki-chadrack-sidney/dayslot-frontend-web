import { redirect } from "next/navigation";
import { Suspense } from "react";

import { FocusTimerProvider } from "@/components/planner/focus-timer";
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
    <FocusTimerProvider>
      <PlannerShell
        userId={userId}
        userName={displayName(email)}
        userEmail={email ?? ""}
        today={toDateKey(new Date())}
      />
    </FocusTimerProvider>
  );
}

function PlannerSkeleton() {
  return (
    <div
      className="flex min-h-0 flex-1 animate-pulse motion-reduce:animate-none"
      role="status"
      aria-label="Chargement du planning"
    >
      <aside className="hidden w-[244px] shrink-0 flex-col gap-4 border-r planner-line p-3 lg:flex">
        <div className="flex h-8 items-center gap-2">
          <div className="h-5 w-20 rounded bg-muted" />
          <div className="ml-auto flex gap-1">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="size-7 rounded-md bg-muted/70" />
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <div className="h-4 w-24 rounded bg-muted" />
          <div className="h-8 w-full rounded-lg bg-muted/70" />
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="h-14 rounded-xl bg-muted/50" />
          ))}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-14 items-center justify-between border-b planner-line px-4">
          <div className="h-8 w-40 rounded-lg bg-muted/70" />
          <div className="h-8 w-52 rounded-lg bg-muted/70" />
        </div>

        <div className="flex min-h-0 flex-1">
          <div className="flex min-w-0 flex-1 overflow-hidden">
            {Array.from({ length: 3 }, (_, index) => (
              <div
                key={index}
                className="flex w-[248px] shrink-0 flex-col gap-2 border-r planner-line p-3"
              >
                <div className="h-5 w-28 rounded bg-muted" />
                <div className="h-8 w-full rounded-lg bg-muted/60" />
                {Array.from({ length: 4 }, (_, card) => (
                  <div key={card} className="h-16 rounded-xl bg-muted/50" />
                ))}
              </div>
            ))}
          </div>

          <aside className="hidden w-[300px] shrink-0 flex-col gap-3 border-l planner-line p-3 xl:flex">
            <div className="h-5 w-24 rounded bg-muted" />
            <div className="h-6 w-16 rounded-md bg-muted/60" />
            <div className="mt-1 flex flex-col gap-3">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="h-12 rounded-lg bg-muted/40" />
              ))}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
