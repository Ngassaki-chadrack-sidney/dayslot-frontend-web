import { MailCheck } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function Page() {
  return (
    <div className="flex flex-col gap-6">
      <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
        <MailCheck className="size-6" />
      </span>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">
          Vérifie ta boîte mail
        </h1>
        <p className="text-sm text-muted-foreground">
          On t&apos;a envoyé un lien de confirmation. Clique dessus pour activer
          ton compte, puis reviens te connecter.
        </p>
      </div>
      <Button asChild className="h-11 w-full">
        <Link href="/auth/login">Aller à la connexion</Link>
      </Button>
    </div>
  );
}
