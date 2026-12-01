"use client";

import { useActionState } from "react";
import { CheckIcon, HandIcon } from "lucide-react";
import { LIMITS } from "@/core/problem-rules";
import { buttonVariants } from "@/ui/button";
import { Textarea } from "@/ui/input";
import type { ContributionFormState } from "../actions";
import { T } from "@/i18n/t";

type Props = {
  contribute: (prev: ContributionFormState, formData: FormData) => Promise<ContributionFormState>;
  withdraw: () => Promise<void>;
  /** The viewer's own Contribution, or null if they haven't clicked yet. */
  mine: { experience: string | null } | null;
};

export function ContributionForm({ contribute, withdraw, mine }: Props) {
  const [state, formAction, pending] = useActionState(contribute, { error: null, experience: "", attempt: 0 });
  // After a failed save, show what they typed; otherwise show what is saved.
  const text = state.error ? state.experience : (mine?.experience ?? "");

  return (
    <div className="grid gap-4">
      {mine && (
        <p role="status" className="inline-flex w-fit items-center gap-2 rounded-full bg-success-soft px-4 py-2 text-[15px] font-semibold text-success">
          <CheckIcon className="size-4" aria-hidden="true" />
          <span>
            <T>You face this too.</T>
          </span>
        </p>
      )}
      {/* React resets a form after its action runs; a new key re-creates it with the right text. */}
      <form key={`${state.attempt}:${mine?.experience ?? ""}`} action={formAction} className="grid gap-3" noValidate>
        <label htmlFor="experience" className="text-sm font-semibold">
          <T>Your experience (optional)</T>
        </label>
        <Textarea
          id="experience"
          name="experience"
          rows={3}
          defaultValue={text}
          maxLength={LIMITS.experience.max}
          placeholder="What happened when you faced it?"
          aria-invalid={Boolean(state.error)}
          aria-describedby={state.error ? "experience-error" : undefined}
        />
        {state.error && (
          <p id="experience-error" className="text-sm font-medium text-destructive">
            {state.error}
          </p>
        )}
        <div>
          <button disabled={pending} className={buttonVariants({ variant: mine ? "default" : "brand", size: "lg" })}>
            <HandIcon aria-hidden="true" />
            <span>
              <T>{mine ? "Save experience" : "I face this too"}</T>
            </span>
          </button>
        </div>
      </form>
      {mine && (
        <form action={withdraw}>
          <button className={buttonVariants({ variant: "ghost", size: "sm" })}><T>Undo “I face this too”</T></button>
        </form>
      )}
    </div>
  );
}
