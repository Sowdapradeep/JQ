"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "lucide-react";
import { COUNTRIES, PLACES } from "@/core/places";
import { PROFESSION_SUGGESTIONS, USERNAME_REGEX, normaliseUsername } from "@/core/profile-rules";
import type { PickOption, PickOptions } from "@/core/profiles";
import { Button, buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { Input, Textarea } from "@/ui/input";
import { Field } from "@/ui/label";
import { AvatarPicker } from "./avatar-picker";
import { EMPTY_PROFILE_STATE, type ProfileFormState, type ProfileInitialData } from "./form-state";
import { EducationList, LanguagesField, WorkExperienceList, WorkedProjectsList } from "./repeatable-lists";

const CARD =
  "grid gap-6 rounded-[28px] border border-foreground/10 bg-card p-6 shadow-[0_1px_0_rgba(0,0,0,0.04),0_18px_40px_-28px_rgba(0,0,0,0.35)] sm:p-8";

const STEP_1_KEYS = new Set(["name", "username", "phoneNumber", "email", "address", "city", "country"]);
const STEP_2_KEYS = new Set(["profession", "skills", "interests", "otherInterests", "languages"]);

function PickGroup({
  legend,
  subtitle,
  name,
  options,
  selected,
  error,
  otherInitial,
  otherError,
}: {
  legend: string;
  subtitle: string;
  name: "skills" | "interests";
  options: PickOption[];
  selected: string[];
  error?: string;
  otherInitial?: string;
  otherError?: string;
}) {
  const checked = useMemo(() => new Set(selected), [selected]);
  const [othersOpen, setOthersOpen] = useState(Boolean(otherInitial?.trim() || otherError));
  const [otherText, setOtherText] = useState(otherInitial ?? "");
  return (
    <fieldset className="grid gap-3">
      <legend className="font-display text-lg font-extrabold tracking-tight">
        {legend} <span className="text-brand">*</span>
      </legend>
      <p className="text-sm text-muted-foreground">{subtitle}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.id}
            className="flex cursor-pointer items-center gap-2 rounded-full border border-foreground/15 bg-background/60 px-3.5 py-2 text-sm transition-colors hover:border-foreground/30 has-[:checked]:border-brand has-[:checked]:bg-brand/15 has-[:checked]:font-semibold"
          >
            <input type="checkbox" name={name} value={o.id} defaultChecked={checked.has(o.id)} className="size-4 accent-[var(--brand)]" />
            <span>{o.name}</span>
          </label>
        ))}
        {otherInitial !== undefined && (
          <button
            type="button"
            aria-pressed={othersOpen}
            onClick={() => setOthersOpen((prev) => !prev)}
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors",
              othersOpen
                ? "border-brand bg-brand/15 font-semibold text-foreground"
                : "border-foreground/15 bg-background/60 text-foreground hover:border-foreground/30",
            )}
          >
            <span>Others</span>
          </button>
        )}
      </div>

      {otherInitial !== undefined && (
        <>
          <input type="hidden" name="otherInterestsEnabled" value={othersOpen ? "1" : "0"} />
          {othersOpen && (
            <div className="grid gap-2 rounded-2xl border border-foreground/15 bg-background/40 p-4">
              <label htmlFor="profile-other-interests" className="text-sm font-semibold">
                Other Problem Domain Information
              </label>
              <Textarea
                id="profile-other-interests"
                name="otherInterests"
                value={otherText}
                onChange={(e) => setOtherText(e.target.value)}
                placeholder="Write the problem domain(s) or topic details you are interested in..."
                className="min-h-20"
                aria-invalid={Boolean(otherError)}
              />
              {otherError && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {otherError}
                </p>
              )}
            </div>
          )}
        </>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function ProfileForm({
  mode,
  action,
  options,
  initial,
}: {
  mode: "onboarding" | "edit";
  action: (prev: ProfileFormState, formData: FormData) => Promise<ProfileFormState>;
  options: PickOptions;
  initial: ProfileInitialData;
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const submitAction = async (prev: ProfileFormState, formData: FormData) => {
    const nextState = await action(prev, formData);
    const keys = Object.keys(nextState.errors);
    if (keys.length > 0) {
      if (keys.some((k) => STEP_1_KEYS.has(k))) setStep(1);
      else if (keys.some((k) => STEP_2_KEYS.has(k))) setStep(2);
      else setStep(3);
    }
    return nextState;
  };
  const [state, formAction, pending] = useActionState(submitAction, EMPTY_PROFILE_STATE);

  const [fullName, setFullName] = useState(initial.name);
  const [username, setUsername] = useState(initial.username);
  const [remoteCheck, setRemoteCheck] = useState<{ handle: string; ok: boolean; message: string } | null>(null);

  const errors = state.errors;
  const v = state.values;
  const cleanUsername = normaliseUsername(username);

  useEffect(() => {
    if (!cleanUsername || !USERNAME_REGEX.test(cleanUsername)) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/profile/username-check?username=${encodeURIComponent(cleanUsername)}`);
        const data = (await res.json()) as { available: boolean; error?: string };
        if (cancelled) return;
        setRemoteCheck({
          handle: cleanUsername,
          ok: data.available,
          message: data.available ? `@${cleanUsername} is available` : (data.error ?? `@${cleanUsername} is taken`),
        });
      } catch {
        // ignore transient check failure
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cleanUsername]);

  const usernameStatus: { state: "idle" | "checking" | "ok" | "taken"; message?: string } = !cleanUsername
    ? { state: "idle" }
    : !USERNAME_REGEX.test(cleanUsername)
      ? { state: "taken", message: "Use 3–24 lowercase letters, numbers, or underscores." }
      : remoteCheck?.handle === cleanUsername
        ? { state: remoteCheck.ok ? "ok" : "taken", message: remoteCheck.message }
        : { state: "checking" };

  const sortedCountries = useMemo(() => [...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name)), []);
  const isWizard = mode === "onboarding";

  return (
    <form action={formAction} className="grid gap-8" noValidate>
      <datalist id="profile-countries">
        {sortedCountries.map((c) => (
          <option key={c.code} value={c.name} />
        ))}
      </datalist>
      <datalist id="profile-cities">
        {PLACES.map((p) => (
          <option key={p.id} value={p.name} />
        ))}
      </datalist>
      <datalist id="profile-professions">
        {PROFESSION_SUGGESTIONS.map((p) => (
          <option key={p} value={p} />
        ))}
      </datalist>

      {isWizard && (
        <nav aria-label="Onboarding steps" className="grid gap-2 sm:grid-cols-3">
          {[
            { num: 1 as const, label: "1. Identity & Location *" },
            { num: 2 as const, label: "2. Profession, Skills & Domains *" },
            { num: 3 as const, label: "3. Optional Details" },
          ].map((item) => {
            const active = step === item.num;
            const completed = step > item.num;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => setStep(item.num)}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition-colors",
                  active
                    ? "border-brand bg-brand/10 text-foreground"
                    : completed
                      ? "border-emerald-500/30 bg-emerald-500/5 text-foreground"
                      : "border-foreground/10 bg-card text-muted-foreground hover:border-foreground/25",
                )}
              >
                <span>{item.label}</span>
                {completed && <CheckIcon className="size-4 text-emerald-600" />}
              </button>
            );
          })}
        </nav>
      )}

      {Object.keys(errors).length > 0 && (
        <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          Please fix the highlighted fields below ({Object.keys(errors).length}{" "}
          {Object.keys(errors).length === 1 ? "issue" : "issues"}).
        </div>
      )}

      {/* Section 1: Identity, Contact & Address (*) */}
      <section className={cn(CARD, isWizard && step !== 1 && "hidden")} aria-labelledby="section-identity">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-foreground/10 pb-4">
          <div>
            <h2 id="section-identity" className="font-display text-2xl font-black tracking-tight">
              Identity &amp; Location
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Required fields marked with * help attribute your posts and connect local communities.</p>
          </div>
          <span className="font-mono text-xs text-brand uppercase">* Required</span>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Full Name *" htmlFor="profile-name" error={errors.name}>
            <Input
              id="profile-name"
              name="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Priya Raman"
              aria-invalid={Boolean(errors.name)}
            />
          </Field>

          <Field
            label="Username *"
            htmlFor="profile-username"
            hint={
              usernameStatus.state === "ok" ? (
                <span className="font-medium text-emerald-600">{usernameStatus.message}</span>
              ) : usernameStatus.state === "taken" ? (
                <span className="font-medium text-destructive">{usernameStatus.message}</span>
              ) : (
                "Unique @handle for public attribution (no anonymous posts)."
              )
            }
            error={errors.username}
          >
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-4 font-mono text-sm text-muted-foreground">@</span>
              <Input
                id="profile-username"
                name="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/^@+/, ""))}
                placeholder="priya_raman"
                className="pl-8 font-mono"
                aria-invalid={Boolean(errors.username)}
              />
            </div>
          </Field>

          <Field label="Phone Number *" htmlFor="profile-phone" error={errors.phoneNumber}>
            <Input
              id="profile-phone"
              name="phoneNumber"
              type="tel"
              required
              defaultValue={v?.phoneNumber ?? initial.phoneNumber}
              placeholder="+91 98765 43210"
              aria-invalid={Boolean(errors.phoneNumber)}
            />
          </Field>

          <Field label="Email *" htmlFor="profile-email" error={errors.email}>
            <Input
              id="profile-email"
              name="email"
              type="email"
              required
              defaultValue={v?.email ?? initial.email}
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
            />
          </Field>
        </div>

        <Field label="Address *" htmlFor="profile-address" error={errors.address}>
          <Input
            id="profile-address"
            name="address"
            required
            defaultValue={v?.address ?? initial.address}
            placeholder="Street address, neighborhood or locality"
            aria-invalid={Boolean(errors.address)}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="City *" htmlFor="profile-city" error={errors.city}>
            <Input
              id="profile-city"
              name="city"
              required
              list="profile-cities"
              defaultValue={v?.city ?? initial.city}
              placeholder="e.g. Chennai"
              aria-invalid={Boolean(errors.city)}
            />
          </Field>

          <Field label="Country *" htmlFor="profile-country" error={errors.country}>
            <Input
              id="profile-country"
              name="country"
              required
              list="profile-countries"
              defaultValue={v?.country ?? initial.country}
              placeholder="e.g. India"
              aria-invalid={Boolean(errors.country)}
            />
          </Field>
        </div>

        {isWizard && (
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-foreground/10 pt-4">
            <Button type="button" size="lg" onClick={() => setStep(2)}>
              Next: Profession &amp; Skills <ArrowRightIcon className="size-4" />
            </Button>
          </div>
        )}
      </section>

      {/* Section 2: Profession, Core Skills, Problem Domains & Languages (*) */}
      <section className={cn(CARD, isWizard && step !== 2 && "hidden")} aria-labelledby="section-skills">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-foreground/10 pb-4">
          <div>
            <h2 id="section-skills" className="font-display text-2xl font-black tracking-tight">
              Profession, Skills &amp; Domains
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Tell us what you do, your strengths, and the problem domains you want to work on.</p>
          </div>
          <span className="font-mono text-xs text-brand uppercase">* Required</span>
        </div>

        <Field label="Current Profession / Status *" htmlFor="profile-profession" error={errors.profession}>
          <Input
            id="profile-profession"
            name="profession"
            required
            list="profile-professions"
            defaultValue={v?.profession ?? initial.profession}
            placeholder="e.g. Software Engineer, Student, Researcher"
            aria-invalid={Boolean(errors.profession)}
          />
        </Field>

        <PickGroup
          legend="Core Skills (Your skills)"
          subtitle="Minimum 1 skill required (up to 10)."
          name="skills"
          options={options.skills}
          selected={v?.skillIds ?? initial.skillIds}
          error={errors.skills}
        />

        <PickGroup
          legend="Interested Problem Domains (Your interests)"
          subtitle="Minimum 1 domain required (up to 10), or click Others to write your own."
          name="interests"
          options={options.interests}
          selected={v?.interestIds ?? initial.interestIds}
          error={errors.interests}
          otherInitial={v?.otherInterests ?? initial.otherInterests}
          otherError={errors.otherInterests}
        />

        <LanguagesField initial={v?.languages ?? initial.languages} error={errors.languages} />

        {isWizard && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-foreground/10 pt-4">
            <Button type="button" variant="outline" size="lg" onClick={() => setStep(1)}>
              <ArrowLeftIcon className="size-4" /> Back
            </Button>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" variant="outline" size="lg" onClick={() => setStep(3)}>
                Optional details <ArrowRightIcon className="size-4" />
              </Button>
              <Button type="submit" size="lg" disabled={pending}>
                {pending ? "Saving…" : "Continue"}
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Section 3: Optional Profile Details */}
      <section className={cn(CARD, isWizard && step !== 3 && "hidden")} aria-labelledby="section-optional">
        <div className="rounded-2xl border border-foreground/15 bg-muted/60 px-4 py-3">
          <p className="font-mono text-xs font-semibold tracking-wider text-brand uppercase">
            Optional — can be added or updated anytime in Profile
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            You can skip any of these right now and update them later from your profile page.
          </p>
        </div>

        <h2 id="section-optional" className="font-display text-2xl font-black tracking-tight">
          Photo, Background &amp; Links
        </h2>

        <div className="grid gap-2">
          <span className="text-sm font-medium">Profile Photo / Avatar</span>
          <AvatarPicker name={fullName} initialAvatarUrl={v?.avatarUrl ?? initial.avatarUrl} error={errors.avatarUrl} />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Secondary Phone Number" htmlFor="profile-phone-alt" error={errors.phoneNumberAlt}>
            <Input
              id="profile-phone-alt"
              name="phoneNumberAlt"
              type="tel"
              defaultValue={v?.phoneNumberAlt ?? initial.phoneNumberAlt}
              placeholder="Optional alternate phone"
            />
          </Field>

          <Field label="Date of Birth" htmlFor="profile-dob" error={errors.dateOfBirth}>
            <Input
              id="profile-dob"
              name="dateOfBirth"
              type="date"
              defaultValue={v?.dateOfBirth ?? initial.dateOfBirth}
            />
          </Field>

          <Field label="Organization / Institution / Company Name" htmlFor="profile-organization" error={errors.organization}>
            <Input
              id="profile-organization"
              name="organization"
              defaultValue={v?.organization ?? initial.organization}
              placeholder="e.g. Civic Innovation Lab"
            />
          </Field>

          <Field label="Years of Work Experience" htmlFor="profile-years" error={errors.yearsOfExperience}>
            <Input
              id="profile-years"
              name="yearsOfExperience"
              type="number"
              min={0}
              max={80}
              defaultValue={v?.yearsOfExperience !== undefined ? String(v.yearsOfExperience ?? "") : initial.yearsOfExperience}
              placeholder="e.g. 4"
            />
          </Field>
        </div>

        <WorkExperienceList initial={v?.pastWorkExperience ?? initial.pastWorkExperience} error={errors.pastWorkExperience} />
        <WorkedProjectsList initial={v?.workedOnProjects ?? initial.workedOnProjects} error={errors.workedOnProjects} />
        <EducationList initial={v?.education ?? initial.education} error={errors.education} />

        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="GitHub URL" htmlFor="profile-github" error={errors.githubUrl}>
            <Input
              id="profile-github"
              name="githubUrl"
              type="url"
              defaultValue={v?.githubUrl ?? initial.githubUrl}
              placeholder="https://github.com/username"
            />
          </Field>

          <Field label="LinkedIn URL" htmlFor="profile-linkedin" error={errors.linkedinUrl}>
            <Input
              id="profile-linkedin"
              name="linkedinUrl"
              type="url"
              defaultValue={v?.linkedinUrl ?? initial.linkedinUrl}
              placeholder="https://linkedin.com/in/username"
            />
          </Field>

          <Field label="Portfolio Website" htmlFor="profile-portfolio" error={errors.portfolioUrl}>
            <Input
              id="profile-portfolio"
              name="portfolioUrl"
              type="url"
              defaultValue={v?.portfolioUrl ?? initial.portfolioUrl}
              placeholder="https://your-site.dev"
            />
          </Field>
        </div>

        {isWizard && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-foreground/10 pt-4">
            <Button type="button" variant="outline" size="lg" onClick={() => setStep(2)}>
              <ArrowLeftIcon className="size-4" /> Back
            </Button>
            <Button type="submit" size="lg" disabled={pending}>
              {pending ? "Saving…" : "Continue"}
            </Button>
          </div>
        )}
      </section>

      {!isWizard && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/profile" className={buttonVariants({ variant: "outline", size: "lg" })}>
            Back to Profile
          </Link>
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      )}
    </form>
  );
}
