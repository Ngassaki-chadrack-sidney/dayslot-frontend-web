import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <Image
      src="/logo.png"
      alt=""
      aria-hidden="true"
      width={36}
      height={36}
      priority
      className={cn("size-9 shrink-0 rounded-xl", className)}
    />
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
          "text-lg font-semibold tracking-tight text-foreground flex justify-center items-center gap-1",
          textClassName,
        )}
      >
        Dayslot <span className="text-primary">planner</span>
      </span>
    </Link>
  );
}
