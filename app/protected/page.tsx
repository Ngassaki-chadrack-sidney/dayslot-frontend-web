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

export default async function ProtectedPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email =
    typeof data?.claims?.email === "string" ? data.claims.email : undefined;

  return (
    <PlannerShell
      userName={displayName(email)}
      today={toDateKey(new Date())}
    />
  );
}
