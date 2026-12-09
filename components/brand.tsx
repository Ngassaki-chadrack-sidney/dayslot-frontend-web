import { CalendarCheck2 } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#0F9D8A] to-[#067647] text-white shadow-sm shadow-emerald-900/25",
        className,
      )}
    >
      <CalendarCheck2 className="size-5" strokeWidth={2.25} />
    </span>
  );
}

export function Brand({
  href = "/",
  className,
  textClassName,
}: {
  href?: string;
  className?: string;
  textClassName?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5", className)}
    >
      <BrandMark />
      <span
        className={cn(
          "text-lg font-semibold tracking-tight text-foreground",
          textClassName,
        )}
      >
        dayslot
      </span>
    </Link>
  );
}
