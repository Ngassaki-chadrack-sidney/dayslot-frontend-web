"use client";

import { AlertCircle, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const inputClassName =
  "h-12 rounded-xl border border-transparent bg-muted px-4 text-sm caret-primary transition-[background-color,border-color,box-shadow] duration-200 focus-visible:border-ring/50 focus-visible:bg-background focus-visible:ring-2 focus-visible:ring-ring/25";

export function ForgotPasswordForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleForgotPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/auth/update-password`,
      });
      if (error) throw error;
      setSuccess(true);

      toast.success("Lien envoyé !", {
        description:
          "Vérifie ta boîte mail pour réinitialiser ton mot de passe.",
      });
    } catch (error: unknown) {
      setError(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue, réessaie.",
      );

      toast.error("Erreur d'envoi", {
        description: "Vérifie ton email et réessaie.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div className={cn("flex flex-col gap-6", className)} {...props}>
        <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
          <CheckCircle2 className="size-6" />
        </span>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-semibold tracking-tight">
            Vérifie ta boîte mail
          </h1>
          <p className="text-sm text-muted-foreground">
            Si un compte existe pour{" "}
            <span className="font-medium text-foreground">{email}</span>, tu
            recevras un lien pour réinitialiser ton mot de passe.
          </p>
        </div>
        <Button asChild variant="outline" className="h-11 w-full">
          <Link href="/auth/login">
            <ArrowLeft className="size-4" />
            Retour à la connexion
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <div className="flex flex-col gap-1.5 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          Mot de passe oublié ?
        </h1>
        <p className="text-sm text-muted-foreground">
          Saisis ton email, on t&apos;envoie un lien pour en choisir un nouveau.
        </p>
      </div>

      <form
        onSubmit={handleForgotPassword}
        className="flex flex-col gap-5"
        noValidate
      >
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="toi@exemple.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClassName}
          />
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <Button
          type="submit"
          className="h-12 w-full rounded-xl bg-foreground text-sm font-semibold text-background shadow-sm transition-[background-color,transform] duration-200 hover:bg-foreground/90 active:scale-[0.99]"
          disabled={isLoading}
        >
          {isLoading && <Loader2 className="size-4 animate-spin" />}
          {isLoading ? "Envoi..." : "Envoyer le lien"}
        </Button>
      </form>

      <Link
        href="/auth/login"
        className="inline-flex items-center justify-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        <ArrowLeft className="size-4" />
        Retour à la connexion
      </Link>
    </div>
  );
}
