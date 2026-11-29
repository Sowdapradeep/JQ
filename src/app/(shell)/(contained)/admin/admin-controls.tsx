"use client";

import { useActionState, useTransition } from "react";
import { BadgeCheckIcon } from "lucide-react";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { Input } from "@/ui/input";
import { changeSettingAction, setVerifiedAction, type SettingFormState } from "./actions";

export function VerifyToggle({ userId, verified }: { userId: string; verified: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={verified}
      onClick={() => start(() => setVerifiedAction(userId, !verified))}
      className={cn(buttonVariants({ variant: verified ? "secondary" : "brand", size: "sm" }))}
    >
      <BadgeCheckIcon aria-hidden="true" /> {verified ? "Remove verification" : "Verify"}
    </button>
  );
}

/** One setting: label, help, number field and Save. Each saves on its own so a mistake in one doesn't block others. */
export function SettingField({ settingKey, label, help, value }: { settingKey: string; label: string; help: string; value: number }) {
  const [state, run, pending] = useActionState<SettingFormState, FormData>(changeSettingAction.bind(null, settingKey), {
    error: null,
    saved: false,
    value: String(value),
    attempt: 0,
  });
  const id = `setting-${settingKey}`;
  return (
    <form key={state.attempt} action={run} className="grid gap-2 border-b border-foreground/10 py-5 last:border-0 sm:grid-cols-[1fr_8rem_auto] sm:items-center sm:gap-4">
      <div>
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        <p className="text-sm text-muted-foreground">{help}</p>
        {state.error && (
          <p role="alert" className="mt-1 text-sm font-medium text-destructive">
            {state.error}
          </p>
        )}
        {state.saved && <p className="mt-1 text-sm font-medium text-success">Saved. It applies right away.</p>}
      </div>
      <Input id={id} name="value" type="number" inputMode="numeric" defaultValue={state.value} aria-invalid={Boolean(state.error)} className="h-11" />
      <button disabled={pending} className={buttonVariants({ size: "sm" })}>
        Save
      </button>
    </form>
  );
}
