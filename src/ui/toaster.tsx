"use client";

import { Toaster as Sonner } from "sonner";

/** Mount once in the root layout. Show messages with `toast()` from "sonner". */
export function Toaster() {
  return (
    <Sonner
      position="bottom-right"
      toastOptions={{
        classNames: {
          toast: "!rounded-lg !border !border-border !bg-popover !text-popover-foreground !shadow-lg",
          description: "!text-muted-foreground",
        },
      }}
    />
  );
}
