"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRightIcon, CopyIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { FREQUENCIES, IMPACTS, LIMITS } from "@/core/problem-rules";
import { FREQUENCY_LABELS, IMPACT_LABELS } from "@/features/problems/labels";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { fieldControl } from "@/ui/input";
import { similarProblemsAction, type DraftMatch, type FormState } from "./actions";
import { LocationField } from "./location-field";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial?: Record<string, string>;
  submitLabel: string;
  /** New Problems only: show similar existing Problems while the title and description are typed. */
  suggestDuplicates?: boolean;
};

/** Class for every text input, textarea and select in the app's forms. */
export const input = cn(fieldControl, "min-h-12 py-3");

/** The site's form card: same radius and shadow as a Panel. */
export const formCard =
  "grid gap-7 rounded-[28px] border border-foreground/10 bg-card p-6 shadow-[0_1px_0_rgba(0,0,0,0.04),0_18px_40px_-28px_rgba(0,0,0,0.35)] sm:p-9";

export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-[15px] font-semibold">
        {label}
      </label>
      {hint && <p className="-mt-1 text-sm text-muted-foreground">{hint}</p>}
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function ProblemForm({ action, initial = {}, submitLabel, suggestDuplicates = false }: Props) {
  const [state, formAction, pending] = useActionState(action, { errors: {}, values: initial, attempt: 0 });
  const v = state.values;
  const e = state.errors;
  const errProps = (k: string) => ({ "aria-invalid": Boolean(e[k]), "aria-describedby": e[k] ? `${k}-error` : undefined });
  const [draft, setDraft] = useState({ title: v.title ?? "", description: v.description ?? "" });

  return (
    // React resets a form after its action runs; a new key per attempt re-creates it with what was typed and picked.
    <form
      key={state.attempt}
      action={formAction}
      className={formCard}
      noValidate
      onInput={(e) => {
        if (!suggestDuplicates) return;
        const form = e.currentTarget;
        setDraft({ title: String(new FormData(form).get("title") ?? ""), description: String(new FormData(form).get("description") ?? "") });
      }}
    >
      {e.form && (
        <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {e.form}
        </p>
      )}
      <Field id="title" label="Title" hint="One line that names the problem." error={e.title}>
        <input
          id="title"
          name="title"
          defaultValue={v.title}
          maxLength={LIMITS.title.max}
          className={cn(input, "font-display text-xl font-extrabold tracking-tight")}
          {...errProps("title")}
        />
      </Field>

      <Field id="description" label="Description" hint="What happens, and why it's a problem." error={e.description}>
        <textarea
          id="description"
          name="description"
          rows={5}
          defaultValue={v.description}
          maxLength={LIMITS.description.max}
          className={cn(input, "leading-relaxed")}
          {...errProps("description")}
        />
      </Field>

      {suggestDuplicates && <DuplicateSuggestions title={draft.title} description={draft.description} />}

      <Field
        id="whoExperiences"
        label="Who experiences it?"
        hint="For example: college students, small shop owners."
        error={e.whoExperiences}
      >
        <input
          id="whoExperiences"
          name="whoExperiences"
          defaultValue={v.whoExperiences}
          maxLength={LIMITS.whoExperiences.max}
          className={input}
          {...errProps("whoExperiences")}
        />
      </Field>

      <Field id="workaround" label="What do people do about it today? (optional)" error={e.workaround}>
        <textarea
          id="workaround"
          name="workaround"
          rows={2}
          defaultValue={v.workaround}
          maxLength={LIMITS.workaround.max}
          className={cn(input, "leading-relaxed")}
          {...errProps("workaround")}
        />
      </Field>

      <div className="grid gap-7 sm:grid-cols-2">
        <Field id="frequency" label="How often?" error={e.frequency}>
          <select id="frequency" name="frequency" defaultValue={v.frequency ?? ""} className={input} {...errProps("frequency")}>
            <option value="" disabled>
              Choose…
            </option>
            {FREQUENCIES.map((f) => (
              <option key={f} value={f}>
                {FREQUENCY_LABELS[f]}
              </option>
            ))}
          </select>
        </Field>
        <Field id="impact" label="How big is the impact?" error={e.impact}>
          <select id="impact" name="impact" defaultValue={v.impact ?? ""} className={input} {...errProps("impact")}>
            <option value="" disabled>
              Choose…
            </option>
            {IMPACTS.map((i) => (
              <option key={i} value={i}>
                {IMPACT_LABELS[i]}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <LocationField initial={{ reach: v.reach, country: v.country, place: v.place }} error={e.location} inputClass={input} />

      <Field id="tags" label="Tags" hint="1 to 5, separated by commas. For example: transport, students" error={e.tags}>
        <input id="tags" name="tags" defaultValue={v.tags} className={input} {...errProps("tags")} />
      </Field>

      <div className="border-t border-foreground/10 pt-6">
        <button disabled={pending} className={cn(buttonVariants({ variant: "brand", size: "lg" }), "h-14 px-8 text-[17px]")}>
          {pending ? "Saving…" : submitLabel} <ArrowUpRightIcon aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}

/**
 * Existing Problems that look like the one being written, fetched a moment after typing stops.
 * Purely advisory: the person can ignore it and post anyway.
 */
function DuplicateSuggestions({ title, description }: { title: string; description: string }) {
  const copy = pages.duplicates;
  const [matches, setMatches] = useState<DraftMatch[]>([]);
  const latest = useRef(0);

  useEffect(() => {
    const ticket = ++latest.current;
    const timer = window.setTimeout(async () => {
      const found = title.trim().length + description.trim().length < 8 ? [] : await similarProblemsAction(title, description);
      if (ticket === latest.current) setMatches(found); // ignore answers to older keystrokes
    }, 450);
    return () => window.clearTimeout(timer);
  }, [title, description]);

  if (matches.length === 0) return null;
  return (
    <section aria-labelledby="duplicates-heading" aria-live="polite" className="rounded-[22px] bg-signal p-5 text-signal-foreground">
      <h2 id="duplicates-heading" className="flex items-center gap-2 font-display text-lg font-black tracking-tight">
        <CopyIcon className="size-4" aria-hidden="true" /> {copy.title}
      </h2>
      <p className="mt-1 text-sm opacity-80">{copy.body}</p>
      <ul className="mt-4 grid gap-2">
        {matches.map((m) => (
          <li key={m.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white/70 px-4 py-3 dark:bg-black/20">
            <span className="min-w-0">
              <span className="block truncate font-semibold">{m.title}</span>
              <span className="font-mono text-[11px] opacity-70">{copy.facing(m.facingCount)}</span>
            </span>
            <Link
              href={`/problems/${m.id}#contributions-heading`}
              target="_blank"
              className={cn(buttonVariants({ size: "sm" }), "shrink-0")}
            >
              I face this too <ArrowUpRightIcon aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
