"use client";

import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";

import { SocialAuthButtons } from "@/components/auth/social-auth-buttons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { t } from "@/lib/motion";
import { toast } from "sonner";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputClassName =
  "h-12 rounded-xl border border-transparent bg-muted px-4 text-sm caret-primary transition-[background-color,border-color,box-shadow] duration-200 focus-visible:border-ring/50 focus-visible:bg-background focus-visible:ring-2 focus-visible:ring-ring/25";

export function LoginForm({
  className,
  next = "/planner",
  ...props
}: React.ComponentPropsWithoutRef<"div"> & { next?: string }) {
  const [step, setStep] = useState<"email" | "password">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const goToPassword = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!EMAIL_RE.test(email.trim())) {
      setError("Entre une adresse email valide.");
      return;
    }
    setStep("password");
  };

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;

      toast.success("Connexion reussie !");
      router.push(next);
      router.refresh();
    } catch (error: unknown) {
      toast.error("Erreur de connexion", {
        description: "Vérifie tes identifiants et réessaie.",
      });
      setError(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue, réessaie.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-7", className)} {...props}>
      <AnimatePresence mode="wait" initial={false}>
        <m.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={t.base}
          className="flex flex-col gap-7"
        >
          {step === "email" ? (
            <>
              <div className="flex flex-col gap-2 text-center">
                <h1 className="text-2xl font-semibold tracking-tight">
                  Content de te revoir
                </h1>
                <p className="text-sm text-muted-foreground">
                  Connecte-toi pour retrouver ta journée.
                </p>
              </div>

              <form
                onSubmit={goToPassword}
                className="flex flex-col gap-4"
                noValidate
              >
                <div className="grid gap-2">
                  <Label htmlFor="email" className="text-sm font-medium">
                    Quel est ton email ?
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="toi@exemple.com"
                    required
                    autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClassName}
                  />
                </div>

                {error && (
                  <div className="ds-error-in flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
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
                  Continuer
                </Button>
              </form>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border/70" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-background px-3 text-muted-foreground">
                    ou
                  </span>
                </div>
              </div>

              <SocialAuthButtons next={next} disabled={isLoading} />
            </>
          ) : (
            <>
              <div className="flex flex-col gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setPassword("");
                    setStep("email");
                  }}
                  className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  <ArrowLeft className="size-4" />
                  Changer d&apos;email
                </button>
                <div className="flex flex-col gap-2">
                  <h1 className="text-2xl font-semibold tracking-tight">
                    Ton mot de passe
                  </h1>
                  <p className="truncate text-sm text-muted-foreground">
                    Pour{" "}
                    <span className="font-medium text-foreground">{email}</span>
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleLogin}
                className="flex flex-col gap-4"
                noValidate
              >
                <div className="grid gap-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="text-sm font-medium">
                      Mot de passe
                    </Label>
                    <Link
                      href="/auth/forgot-password"
                      className="text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                    >
                      Mot de passe oublié ?
                    </Link>
                  </div>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      autoFocus
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputClassName} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground transition-colors hover:text-foreground"
                      aria-label={
                        showPassword
                          ? "Masquer le mot de passe"
                          : "Afficher le mot de passe"
                      }
                      tabIndex={-1}
                    >
                      <span
                        key={showPassword ? "on" : "off"}
                        className="ds-pop grid"
                      >
                        {showPassword ? (
                          <EyeOff className="size-4" />
                        ) : (
                          <Eye className="size-4" />
                        )}
                      </span>
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="ds-error-in flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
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
                  {isLoading ? "Connexion..." : "Se connecter"}
                </Button>
              </form>
            </>
          )}
        </m.div>
      </AnimatePresence>

      <p className="text-center text-sm text-muted-foreground">
        Pas encore de compte ?{" "}
        <Link
          href="/auth/sign-up"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Créer un compte
        </Link>
      </p>
    </div>
  );
}
