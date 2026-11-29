"use client";

import { useOptimistic, useTransition } from "react";
import { cn } from "@/ui/cn";
import { setPreferenceAction } from "./actions";

/** On/off switch for one notification type. */
export function PreferenceSwitch({ type, label, on }: { type: string; label: string; on: boolean }) {
  const [shown, setShown] = useOptimistic(on);
  const [, start] = useTransition();
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
      <span className="text-[15px]">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={shown}
        aria-label={label}
        onClick={() =>
          start(async () => {
            setShown(!shown);
            await setPreferenceAction(type, !shown);
          })
        }
        className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", shown ? "bg-brand" : "bg-muted-foreground/30")}
      >
        <span className={cn("absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform", shown && "translate-x-5")} />
      </button>
    </label>
  );
}
