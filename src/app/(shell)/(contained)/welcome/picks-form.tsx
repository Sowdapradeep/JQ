"use client";

import { useActionState } from "react";
import { ArrowUpRightIcon, CheckIcon } from "lucide-react";
import type { PickOption, PickOptions } from "@/core/profiles";
import { formCard } from "@/app/(shell)/(contained)/problems/problem-form";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import type { PicksFormState } from "./actions";

type Props = {
  action: (prev: PicksFormState, formData: FormData) => Promise<PicksFormState>;
  options: PickOptions;
  initial?: { skillIds: string[]; interestIds: string[] };
  submitLabel: string;
};

export function PicksForm({ action, options, initial, submitLabel }: Props) {
  const [state, run, pending] = useActionState(action, {
    errors: {},
    skillIds: initial?.skillIds ?? [],
    interestIds: initial?.interestIds ?? [],
    attempt: 0,
  });

  return (
    // A new key per attempt re-creates the form with what was ticked, since React resets forms after actions.
    <form key={state.attempt} action={run} className={cn(formCard, "gap-10")} noValidate>
      <PickGroup
        name="skillIds"
        legend="Your skills"
        hint="What can you bring to a solution? Pick 1 to 10."
        options={options.skills}
        checked={state.skillIds}
        error={state.errors.skills}
      />
      <PickGroup
        name="interestIds"
        legend="Your interests"
        hint="Which kinds of problems do you care about? Pick 1 to 10."
        options={options.interests}
        checked={state.interestIds}
        error={state.errors.interests}
      />
      <div className="border-t border-foreground/10 pt-6">
        <button disabled={pending} className={cn(buttonVariants({ variant: "brand", size: "lg" }), "h-14 px-8 text-[17px]")}>
          {pending ? "Saving…" : submitLabel} <ArrowUpRightIcon aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}

function PickGroup({
  name,
  legend,
  hint,
  options,
  checked,
  error,
}: {
  name: string;
  legend: string;
  hint: string;
  options: PickOption[];
  checked: string[];
  error?: string;
}) {
  const errorId = `${name}-error`;
  return (
    <fieldset className="grid gap-4" aria-describedby={error ? errorId : undefined} aria-invalid={Boolean(error)}>
      <legend className="mb-3 font-display text-[clamp(1.6rem,3vw,2.2rem)] leading-none font-black tracking-tight lowercase">{legend}</legend>
      <p className="text-[15px] text-muted-foreground">{hint}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.id}
            className="group inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-foreground/15 px-4 py-2 text-[15px] font-medium transition-all select-none hover:border-foreground/40 has-[:checked]:-rotate-1 has-[:checked]:border-transparent has-[:checked]:bg-brand has-[:checked]:text-white has-[:checked]:shadow-[0_10px_24px_-12px_rgba(239,87,43,0.9)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
          >
            <input type="checkbox" name={name} value={o.id} defaultChecked={checked.includes(o.id)} className="sr-only" />
            <CheckIcon className="hidden size-4 group-has-[:checked]:block" aria-hidden="true" />
            {o.name}
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
