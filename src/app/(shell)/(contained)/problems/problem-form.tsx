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
import { T, useT } from "@/i18n/t";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  /** Keep what's typed on this device under this key, so nothing is lost (new problems only). */
  draftKey?: string;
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
        <T>{label}</T>
      </label>
      {hint && (
        <p className="-mt-1 text-sm text-muted-foreground">
          <T>{hint}</T>
        </p>
      )}
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive">
          <T>{error}</T>
        </p>
      )}
    </div>
  );
}

/** Fields saved in a draft (everything the person types or picks). */
const DRAFT_FIELDS = ["title", "description", "whoExperiences", "workaround", "frequency", "impact", "tags", "reach", "country", "place"];

/** The draft key used by "Post a problem"; the problem page clears it after a successful post. */
export const NEW_PROBLEM_DRAFT = "cx-draft:new-problem";

export function ProblemForm({ action, initial = {}, submitLabel, suggestDuplicates = false, draftKey }: Props) {
  const [state, formAction, pending] = useActionState(action, { errors: {}, values: initial, attempt: 0 });
  // A draft saved on this device earlier (closed tab, lost connection, crash) fills the form again.
  const [restored, setRestored] = useState<Record<string, string> | null>(null);
  const t = useT();
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    if (!draftKey || state.attempt > 0) return;
    try {
      const saved = JSON.parse(localStorage.getItem(draftKey) ?? "null") as Record<string, string> | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the device's saved draft once, after hydration
      if (saved && Object.values(saved).some((x) => x && x !== "everywhere")) setRestored(saved);
    } catch {
      // Storage blocked or broken draft: start empty.
    }
  }, [draftKey, state.attempt]);
  const saveDraft = (form: HTMLFormElement) => {
    if (!draftKey) return;
    const data = new FormData(form);
    try {
      localStorage.setItem(draftKey, JSON.stringify(Object.fromEntries(DRAFT_FIELDS.map((k) => [k, String(data.get(k) ?? "")]))));
    } catch {
      // Storage full or blocked: nothing to do.
    }
  };
  const discardDraft = () => {
    if (draftKey) localStorage.removeItem(draftKey);
    setRestored(null);
  };
  const v = state.attempt === 0 && restored ? { ...state.values, ...restored } : state.values;
  const e = state.errors;
  const errProps = (k: string) => ({ "aria-invalid": Boolean(e[k]), "aria-describedby": e[k] ? `${k}-error` : undefined });
  const [draft, setDraft] = useState({ title: v.title ?? "", description: v.description ?? "" });

  return (
    // React resets a form after its action runs; a new key per attempt re-creates it with what was typed and picked.
    <form
      key={`${state.attempt}-${restored ? "draft" : "new"}`}
      action={formAction}
      className={formCard}
      noValidate
      onSubmit={(ev) => {
        // Offline, the request can't reach us: keep everything on screen instead of failing.
        if (!navigator.onLine) {
          ev.preventDefault();
          saveDraft(ev.currentTarget);
          setOffline(true);
        } else setOffline(false);
      }}
      onInput={(e) => {
        const form = e.currentTarget;
        saveDraft(form);
        if (!suggestDuplicates) return;
        setDraft({ title: String(new FormData(form).get("title") ?? ""), description: String(new FormData(form).get("description") ?? "") });
      }}
    >
      {v.clanId && <input type="hidden" name="clanId" value={v.clanId} />}
      {restored && state.attempt === 0 && (
        <p role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-info-soft px-4 py-3 text-sm font-medium text-info">
          <T>We kept what you typed last time on this device.</T>
          <button type="button" onClick={discardDraft} className="rounded-full border border-current/30 px-3 py-1 hover:bg-current/10">
            <T>Start fresh</T>
          </button>
        </p>
      )}
      {offline && (
        <p role="alert" className="rounded-2xl bg-warning-soft px-4 py-3 text-sm font-medium text-warning">
          You&apos;re offline. Your text is kept on this device; press {submitLabel} again when you&apos;re back online.
        </p>
      )}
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

      <Field
        id="description"
        label="Description"
        hint="What happens, and why it's a problem. Problems are public: don't include anyone's full name, phone number, address or health details."
        error={e.description}
      >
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
              {t("Choose…")}
            </option>
            {FREQUENCIES.map((f) => (
              <option key={f} value={f}>
                {t(FREQUENCY_LABELS[f])}
              </option>
            ))}
          </select>
        </Field>
        <Field id="impact" label="How big is the impact?" error={e.impact}>
          <select id="impact" name="impact" defaultValue={v.impact ?? ""} className={input} {...errProps("impact")}>
            <option value="" disabled>
              {t("Choose…")}
            </option>
            {IMPACTS.map((i) => (
              <option key={i} value={i}>
                {t(IMPACT_LABELS[i])}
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
          {t(pending ? "Saving…" : submitLabel)} <ArrowUpRightIcon aria-hidden="true" />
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
