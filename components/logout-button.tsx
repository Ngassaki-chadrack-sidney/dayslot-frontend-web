"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

export function LogoutButton() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const logout = async () => {
    setIsLoading(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    toast.success("Déconnexion réussie !");
    router.push("/auth/login");
    router.refresh();
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={logout}
      disabled={isLoading}
      className="gap-2 text-muted-foreground hover:text-foreground w-full flex justify-start items-center"
    >
      <LogOut className="size-4" />
      <span className="hidden sm:inline">Déconnexion</span>
    </Button>
  );
}
