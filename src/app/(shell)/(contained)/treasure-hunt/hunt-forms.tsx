"use client";

import { useActionState, useOptimistic, useTransition } from "react";
import { CURRENCIES, HUNT_LIMITS } from "@/core/treasure-hunt";
import { formCard, input } from "@/app/(shell)/(contained)/problems/problem-form";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { Input, NativeSelect, Textarea } from "@/ui/input";
import {
  applyAction,
  assignAction,
  createPreciousAction,
  sendBackAction,
  starSubmissionAction,
  submitWorkAction,
  type HuntFormState,
} from "./actions";

const EMPTY: HuntFormState = { errors: {}, message: null, values: {}, attempt: 0 };

function Message({ state }: { state: HuntFormState }) {
  return state.message ? (
    <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
      {state.message}
    </p>
  ) : null;
}

function FieldError({ text }: { text?: string }) {
  return text ? <p className="text-sm font-medium text-destructive">{text}</p> : null;
}

/** Tomorrow as yyyy-mm-dd, the earliest deadline the date picker offers. */
const tomorrow = () => new Date(Date.now() + 864e5).toISOString().slice(0, 10);

export function PreciousForm() {
  const [state, run, pending] = useActionState(createPreciousAction, EMPTY);
  const v = state.values;
  const e = state.errors;
  return (
    <form key={state.attempt} action={run} className={formCard} noValidate>
      <Message state={state} />
      <div className="grid gap-2">
        <label htmlFor="hunt-title" className="text-[15px] font-semibold">
          Title
        </label>
        <input id="hunt-title" name="title" defaultValue={v.title} maxLength={HUNT_LIMITS.title.max} className={cn(input, "font-display text-xl font-extrabold")} aria-invalid={Boolean(e.title)} />
        <FieldError text={e.title} />
      </div>
      <div className="grid gap-2">
        <label htmlFor="hunt-description" className="text-[15px] font-semibold">
          The work, and what “done” looks like
        </label>
        <textarea id="hunt-description" name="description" rows={6} defaultValue={v.description} className={input} aria-invalid={Boolean(e.description)} />
        <FieldError text={e.description} />
      </div>
      <div className="grid gap-7 sm:grid-cols-[1fr_10rem]">
        <div className="grid gap-2">
          <label htmlFor="hunt-reward" className="text-[15px] font-semibold">
            Reward
          </label>
          <input id="hunt-reward" name="rewardAmount" type="number" min={1} inputMode="numeric" defaultValue={v.rewardAmount} className={input} aria-invalid={Boolean(e.rewardAmount)} />
          <FieldError text={e.rewardAmount} />
        </div>
        <div className="grid gap-2">
          <label htmlFor="hunt-currency" className="text-[15px] font-semibold">
            Currency
          </label>
          <select id="hunt-currency" name="rewardCurrency" defaultValue={v.rewardCurrency || "INR"} className={input}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <FieldError text={e.rewardCurrency} />
        </div>
      </div>
      <div className="grid gap-2">
        <label htmlFor="hunt-links" className="text-[15px] font-semibold">
          Links (optional, https://, one per line)
        </label>
        <textarea id="hunt-links" name="links" rows={2} defaultValue={v.links} className={input} aria-invalid={Boolean(e.links)} />
        <FieldError text={e.links} />
      </div>
      <div className="border-t border-foreground/10 pt-6">
        <button disabled={pending} className={cn(buttonVariants({ variant: "brand", size: "lg" }), "h-14 px-8 text-[17px]")}>
          Post Precious Problem
        </button>
      </div>
    </form>
  );
}

export function ApplyForm({ id, clans }: { id: string; clans: { id: string; name: string }[] }) {
  const [state, run, pending] = useActionState(applyAction.bind(null, id), EMPTY);
  return (
    <form key={state.attempt} action={run} className="grid gap-3" noValidate>
      <Message state={state} />
      <label htmlFor="pitch" className="font-display text-xl font-black tracking-tight">
        Apply for this work
      </label>
      <Textarea id="pitch" name="pitch" rows={3} defaultValue={state.values.pitch} placeholder="Why you, and how long it will take." aria-invalid={Boolean(state.errors.pitch)} />
      <FieldError text={state.errors.pitch} />
      {clans.length > 0 && (
        <div className="grid gap-1.5">
          <label htmlFor="apply-clan" className="text-sm font-semibold">
            Apply as
          </label>
          <NativeSelect id="apply-clan" name="clanId" defaultValue={state.values.clanId ?? ""}>
            <option value="">Just me</option>
            {clans.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </NativeSelect>
        </div>
      )}
      <div>
        <button disabled={pending} className={buttonVariants({ variant: "brand", size: "lg" })}>
          Apply
        </button>
      </div>
    </form>
  );
}

export function AssignForm({ id, applicationId, reassign, name }: { id: string; applicationId: string; reassign: boolean; name: string }) {
  const [state, run, pending] = useActionState(assignAction.bind(null, id, applicationId, reassign), EMPTY);
  const fieldId = `deadline-${applicationId}`;
  return (
    <form key={state.attempt} action={run} className="flex flex-wrap items-end gap-2">
      <div className="grid gap-1">
        <label htmlFor={fieldId} className="text-xs font-semibold">
          Deadline
        </label>
        <Input id={fieldId} name="deadline" type="date" min={tomorrow()} required defaultValue={state.values.deadline} className="h-10 w-44" />
      </div>
      <button disabled={pending} className={buttonVariants({ size: "sm" })} aria-label={`${reassign ? "Reassign" : "Assign"} to ${name}`}>
        {reassign ? "Reassign" : "Assign"}
      </button>
      {state.message && <p className="w-full text-sm font-medium text-destructive">{state.message}</p>}
    </form>
  );
}

export function SubmitWorkForm({ id }: { id: string }) {
  const [state, run, pending] = useActionState(submitWorkAction.bind(null, id), EMPTY);
  return (
    <form key={state.attempt} action={run} className="grid gap-3" noValidate>
      <Message state={state} />
      <label htmlFor="work-body" className="font-display text-xl font-black tracking-tight">
        Submit your work
      </label>
      <Textarea id="work-body" name="body" rows={4} defaultValue={state.values.body} placeholder="What you did and where to find it." aria-invalid={Boolean(state.errors.body)} />
      <FieldError text={state.errors.body} />
      <label htmlFor="work-links" className="text-sm font-semibold">
        Links (https://, one per line)
      </label>
      <Textarea id="work-links" name="links" rows={2} className="min-h-16" defaultValue={state.values.links} />
      <FieldError text={state.errors.links} />
      <div>
        <button disabled={pending} className={buttonVariants({ variant: "brand", size: "lg" })}>
          Submit work
        </button>
      </div>
    </form>
  );
}

export function SendBackForm({ id }: { id: string }) {
  const [state, run, pending] = useActionState(sendBackAction.bind(null, id), EMPTY);
  return (
    <form key={state.attempt} action={run} className="grid gap-2" noValidate>
      <label htmlFor="send-back-note" className="text-sm font-semibold">
        Or send it back with a note
      </label>
      <Textarea id="send-back-note" name="note" rows={2} className="min-h-16" defaultValue={state.values.note} aria-invalid={Boolean(state.errors.note)} />
      <FieldError text={state.errors.note} />
      <div>
        <button disabled={pending} className={buttonVariants({ variant: "outline" })}>
          Send back
        </button>
      </div>
    </form>
  );
}

export function SubmissionStar({ id, submissionId, starred, count }: { id: string; submissionId: string; starred: boolean; count: number }) {
  const [shown, setShown] = useOptimistic({ starred, count });
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={shown.starred}
      onClick={() =>
        start(async () => {
          setShown({ starred: !shown.starred, count: shown.count + (shown.starred ? -1 : 1) });
          await starSubmissionAction(id, submissionId, !shown.starred);
        })
      }
      className={buttonVariants({ variant: shown.starred ? "signal" : "outline", size: "sm" })}
    >
      ★ {shown.count} {shown.starred ? "Starred" : "Star"}
    </button>
  );
}
