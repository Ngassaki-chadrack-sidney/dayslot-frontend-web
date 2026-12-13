import { redirect } from "next/navigation";
import { Suspense } from "react";

import { FocusTimerProvider } from "@/components/planner/focus-timer";
import { PlannerShell } from "@/components/planner/planner-shell";
import { toDateKey } from "@/components/planner/planner-data";
import { createClient } from "@/lib/supabase/server";

import PlannerLoading from "@/components/planner/PlannerLoading";

function displayName(email: string | undefined) {
  if (!email) {
    return "toi";
  }

  const name = email.split("@")[0];
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export default function ProtectedPage() {
  return (
    <Suspense fallback={<PlannerLoading />}>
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
