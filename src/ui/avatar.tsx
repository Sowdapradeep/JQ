"use client";

import { Avatar as AvatarPrimitive } from "radix-ui";
import { cn } from "./cn";

const SIZES = {
  xs: "size-[clamp(1.25rem,5.4vw,1.5rem)] text-[10px] sm:size-6",
  sm: "size-[clamp(1.5rem,6.5vw,2rem)] text-xs sm:size-8",
  md: "size-[clamp(2rem,8vw,2.5rem)] text-xs sm:size-10 sm:text-sm",
  lg: "size-[clamp(3rem,13vw,4rem)] text-base sm:size-16 sm:text-xl",
} as const;

/** A person's or Clan's picture, falling back to their initial. Decorative: put the name in text beside it. */
export function Avatar({
  src,
  name,
  size = "sm",
  className,
}: {
  src?: string | null;
  name: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      className={cn("relative flex shrink-0 overflow-hidden rounded-full", SIZES[size], className)}
    >
      {src && <AvatarPrimitive.Image src={src} alt="" className="aspect-square size-full object-cover" />}
      <AvatarPrimitive.Fallback
        aria-hidden="true"
        className="flex size-full items-center justify-center bg-accent font-semibold text-accent-foreground"
      >
        {name.trim().charAt(0).toUpperCase() || "?"}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}
