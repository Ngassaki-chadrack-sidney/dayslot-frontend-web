import Link from "next/link";

import { LogoutButton } from "@/components/logout-button";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export async function AuthButton() {
  const supabase = await createClient();

  // You can also use getUser() which will be slower.
  const { data } = await supabase.auth.getClaims();

  const user = data?.claims;

  if (!user) {
    return (
      <div className="flex gap-2">
        <Button asChild size="sm" variant="outline">
          <Link href="/auth/login">Se connecter</Link>
        </Button>
        <Button asChild size="sm">
          <Link href="/auth/sign-up">Créer un compte</Link>
        </Button>
      </div>
    );
  }

  const email = typeof user.email === "string" ? user.email : "Mon compte";
  const initial = email.charAt(0).toUpperCase();

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-2.5 rounded-full border border-border bg-card py-1 pl-1 pr-3">
        <span className="grid size-7 place-items-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
          {initial}
        </span>
        <span className="hidden max-w-[160px] truncate text-sm text-muted-foreground sm:block">
          {email}
        </span>
      </div>
      <LogoutButton />
    </div>
  );
}
