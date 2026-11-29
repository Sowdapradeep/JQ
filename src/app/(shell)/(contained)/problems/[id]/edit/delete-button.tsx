"use client";

import { Trash2Icon } from "lucide-react";
import { buttonVariants } from "@/ui/button";

/** Asks before deleting, so a mis-tap doesn't remove a Problem. */
export function DeleteButton() {
  return (
    <button
      className={buttonVariants({ variant: "destructive" })}
      onClick={(e) => {
        if (!confirm("Delete this problem? This can't be undone.")) e.preventDefault();
      }}
    >
      <Trash2Icon aria-hidden="true" /> Delete problem
    </button>
  );
}
