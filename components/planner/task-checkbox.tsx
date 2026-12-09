"use client";

import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export function TaskCheckbox({
  checked,
  onToggle,
  label,
  size = "md",
  className,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={checked}
      aria-label={label}
      className={cn(
        "grid shrink-0 place-items-center rounded-[5px] border-[1.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
        size === "sm" ? "size-4" : "size-[18px]",
        checked
          ? "border-[hsl(var(--today))] bg-[hsl(var(--today))] text-white"
          : "border-muted-foreground/35 bg-background hover:border-muted-foreground/60",
        className,
      )}
    >
      {checked && <Check className="size-3" strokeWidth={3.5} />}
    </button>
  );
}
