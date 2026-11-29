import { buttonVariants } from "@/ui/button";

/** Plain strings (no "use client"), so both server and client components can use them. */
export const primaryButton = buttonVariants();
export const secondaryButton = buttonVariants({ variant: "outline" });
/** Compact buttons inside lists and cards (Edit, Delete, Approve…). */
export const smallButton = buttonVariants({ variant: "outline", size: "sm" });
export const smallPrimaryButton = buttonVariants({ size: "sm" });
