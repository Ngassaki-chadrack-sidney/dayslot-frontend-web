import { CalendarClock, ListTodo, Timer } from "lucide-react";
import { Suspense } from "react";

import { createClient } from "@/lib/supabase/server";

async function SignedInAs() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return (
    <span className="font-medium text-foreground">
      {data?.claims?.email ?? "ton compte"}
    </span>
  );
}

const placeholders = [
  {
    icon: ListTodo,
    title: "Brain dump",
    text: "Toutes tes idées au même endroit.",
  },
  {
    icon: CalendarClock,
    title: "Calendrier",
    text: "Une colonne par jour, à ton rythme.",
  },
  {
    icon: Timer,
    title: "Timebox",
    text: "Donne une heure à chaque tâche.",
  },
];

export default function ProtectedPage() {
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">
          Bienvenue sur dayslot
        </h1>
        <p className="text-muted-foreground">
          Tu es connecté en tant que{" "}
          <Suspense fallback={<span>ton compte</span>}>
            <SignedInAs />
          </Suspense>
          .
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {placeholders.map((item) => (
          <div
            key={item.title}
            className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
              <item.icon className="size-5" />
            </span>
            <h2 className="text-sm font-semibold">{item.title}</h2>
            <p className="text-sm text-muted-foreground">{item.text}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-dashed border-border p-8 text-center">
        <p className="text-sm text-muted-foreground">
          Le planner arrive bientôt. La connexion est prête, on construit la
          suite.
        </p>
      </div>
    </div>
  );
}
