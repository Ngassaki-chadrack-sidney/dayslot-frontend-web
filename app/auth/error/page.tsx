import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";

async function ErrorContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  return (
    <p className="text-sm text-muted-foreground">
      {params?.error
        ? params.error
        : "Une erreur inattendue est survenue pendant la connexion."}
    </p>
  );
}

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <div className="flex flex-col gap-6">
      <span className="grid size-12 place-items-center rounded-2xl bg-destructive/10 text-destructive">
        <AlertTriangle className="size-6" />
      </span>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">
          La connexion a échoué
        </h1>
        <Suspense
          fallback={
            <p className="text-sm text-muted-foreground">Chargement…</p>
          }
        >
          <ErrorContent searchParams={searchParams} />
        </Suspense>
      </div>
      <div className="flex flex-col gap-2">
        <Button asChild className="h-11 w-full">
          <Link href="/auth/login">Réessayer</Link>
        </Button>
        <Button asChild variant="ghost" className="h-10 w-full">
          <Link href="/">Retour à l&apos;accueil</Link>
        </Button>
      </div>
    </div>
  );
}
