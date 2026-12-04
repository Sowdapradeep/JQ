"use client";

import { useActionState } from "react";
import { ArrowUpRightIcon } from "lucide-react";
import { CLAN_LIMITS } from "@/core/clan-rules";
import { ProblemPicker } from "@/features/clans/problem-picker";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import type { FormState } from "../problems/actions";
import { Field, formCard, input } from "../problems/problem-form";
import type { ClanProblemOption } from "./rooms-actions";

export function ClanForm({
  action,
  domains = [],
  initialProblems = [],
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  domains?: string[];
  initialProblems?: ClanProblemOption[];
}) {
  const [state, formAction, pending] = useActionState(action, { errors: {}, values: {}, attempt: 0 });
  const v = state.values;
  const e = state.errors;
  const errProps = (k: string) => ({ "aria-invalid": Boolean(e[k]), "aria-describedby": e[k] ? `${k}-error` : undefined });

  return (
    // React resets a form after its action runs; a new key per attempt re-creates it with what was typed.
    <form key={state.attempt} action={formAction} className={formCard} noValidate>
      <datalist id="new-clan-domains">
        {domains.map((d) => (
          <option key={d} value={d} />
        ))}
      </datalist>
      <Field id="name" label="Clan name" hint="Short and memorable. For example: Bus Fixers" error={e.name}>
        <input
          id="name"
          name="name"
          defaultValue={v.name}
          maxLength={CLAN_LIMITS.name.max}
          className={cn(input, "font-display text-xl font-extrabold tracking-tight")}
          {...errProps("name")}
        />
      </Field>

      <Field id="domain" label="Problem domain (optional)" hint="For example: Education, Transport, Water, Health" error={e.domain}>
        <input
          id="domain"
          name="domain"
          list="new-clan-domains"
          defaultValue={v.domain}
          maxLength={CLAN_LIMITS.domain.max}
          placeholder="e.g. Transport"
          className={input}
          {...errProps("domain")}
        />
      </Field>

      <Field id="description" label="What is the Clan about? (optional)" error={e.description}>
        <textarea
          id="description"
          name="description"
          rows={4}
          defaultValue={v.description}
          maxLength={CLAN_LIMITS.description.max}
          className={cn(input, "leading-relaxed")}
          {...errProps("description")}
        />
      </Field>

      <Field id="avatarUrl" label="Avatar image link (optional)" hint="An https link to an image. Or upload a picture from the Clan page once it exists." error={e.avatarUrl}>
        <input id="avatarUrl" name="avatarUrl" type="url" defaultValue={v.avatarUrl} className={input} {...errProps("avatarUrl")} />
      </Field>

      <Field
        id="problem-search"
        label="Pick a problem statement (optional)"
        hint="Search existing problems so this Clan starts with a team Problem Room right away."
      >
        <ProblemPicker name="problemId" initialProblems={initialProblems} />
      </Field>

      <div className="border-t border-foreground/10 pt-6">
        <button disabled={pending} className={cn(buttonVariants({ variant: "brand", size: "lg" }), "h-11 px-5 text-sm sm:h-14 sm:px-8 sm:text-[17px]")}>
          {pending ? "Creating…" : "Create Clan"} <ArrowUpRightIcon aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
