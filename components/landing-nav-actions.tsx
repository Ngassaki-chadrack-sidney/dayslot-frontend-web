import Link from "next/link";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export async function LandingNavActions() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (user) {
    return (
      <Button asChild size="sm" className="font-semibold">
        <Link href="/protected">Ouvrir dayslot</Link>
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Button asChild variant="ghost" size="sm" className="font-medium">
        <Link href="/auth/login">Se connecter</Link>
      </Button>
      <Button asChild size="sm" className="font-semibold">
        <Link href="/auth/sign-up">Créer un compte</Link>
      </Button>
    </div>
  );
}

export function LandingNavActionsFallback() {
  return (
    <div className="flex items-center gap-2">
      <Button asChild variant="ghost" size="sm" className="font-medium">
        <Link href="/auth/login">Se connecter</Link>
      </Button>
      <Button asChild size="sm" className="font-semibold">
        <Link href="/auth/sign-up">Créer un compte</Link>
      </Button>
    </div>
  );
}
