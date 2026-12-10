"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Provider = "google" | "apple";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.08-1.92 3.27-4.74 3.27-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-4"
      fill="currentColor"
    >
      <path d="M16.37 12.6c.02 2.46 2.16 3.28 2.18 3.29-.02.06-.34 1.16-1.12 2.3-.68.99-1.38 1.97-2.5 1.99-1.09.02-1.44-.65-2.7-.65-1.25 0-1.64.63-2.68.67-1.07.04-1.89-1.07-2.57-2.06-1.4-2.03-2.47-5.73-1.03-8.23.71-1.24 1.99-2.03 3.37-2.05 1.06-.02 2.06.71 2.7.71.65 0 1.87-.88 3.15-.75.54.02 2.05.22 3.02 1.63-.08.05-1.8 1.06-1.78 3.15M14.3 4.6c.58-.7.97-1.68.86-2.65-.84.03-1.85.56-2.45 1.26-.54.62-1.01 1.61-.88 2.56.93.07 1.89-.47 2.47-1.17" />
    </svg>
  );
}

export function SocialAuthButtons({
  next = "/planner",
  disabled = false,
  className,
}: {
  next?: string;
  disabled?: boolean;
  className?: string;
}) {
  const [loading, setLoading] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);

  const signInWith = async (provider: Provider) => {
    setError(null);
    setLoading(provider);

    const supabase = createClient();
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
      next,
    )}`;

    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo },
    });

    if (error) {
      setError(error.message);
      setLoading(null);
    }
    // On success the browser is redirected to the provider.
  };

  const providers: { id: Provider; label: string; icon: React.ReactNode }[] = [
    { id: "google", label: "Continuer avec Google", icon: <GoogleIcon /> },
    { id: "apple", label: "Continuer avec Apple", icon: <AppleIcon /> },
  ];

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-col gap-3">
        {providers.map((provider) => (
          <Button
            key={provider.id}
            type="button"
            variant="outline"
            className="h-12 w-full justify-center gap-2.5 rounded-xl border-border/70 bg-muted/70 px-4 text-sm font-medium text-foreground shadow-none transition-[background-color,border-color,transform] hover:border-border hover:bg-muted active:scale-[0.99]"
            onClick={() => signInWith(provider.id)}
            disabled={disabled || loading !== null}
            aria-label={provider.label}
          >
            {loading === provider.id ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              provider.icon
            )}
            {provider.label}
          </Button>
        ))}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
