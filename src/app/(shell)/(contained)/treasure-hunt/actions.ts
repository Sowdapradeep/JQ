"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import {
  acceptWork,
  applyForPrecious,
  assignPrecious,
  createPrecious,
  reassignPrecious,
  reopenPrecious,
  sendBackWork,
  starSubmission,
  submitWork,
  type HuntRefusal,
} from "@/core/treasure-hunt";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";

/** One state shape for every Treasure Hunt form: field errors, a refusal message, and what was typed. */
export type HuntFormState = { errors: Record<string, string>; message: string | null; values: Record<string, string>; attempt: number };

const MESSAGES: Record<HuntRefusal, string> = {
  not_found: "That no longer exists.",
  not_verified: "Only verified accounts can post Precious Problems.",
  suspended: "Your account is suspended.",
  not_poster: "Only the poster can do that.",
  own_hunt: "You can't do that on your own Precious Problem.",
  already_applied: "You already applied.",
  not_member: "You can only apply for a Clan you are a member of.",
  wrong_state: "That can't be done at this stage.",
  not_assignee: "Only the assignee can submit work.",
  deadline_not_passed: "Wait until the deadline has passed.",
  bad_deadline: "Choose a deadline in the future.",
  same_assignee: "Choose a different applicant.",
};

type Result = { ok: true } | { ok: false; reason: HuntRefusal } | { ok: false; errors: Record<string, string> };
function toState(result: Result, prev: HuntFormState, values: Record<string, string>): HuntFormState {
  if (result.ok) {
    refresh();
    return { errors: {}, message: null, values: {}, attempt: prev.attempt + 1 };
  }
  return "errors" in result
    ? { errors: result.errors, message: null, values, attempt: prev.attempt + 1 }
    : { errors: {}, message: MESSAGES[result.reason], values, attempt: prev.attempt + 1 };
}

const read = (fd: FormData, ...keys: string[]) => Object.fromEntries(keys.map((k) => [k, String(fd.get(k) ?? "")]));
const linksOf = (raw: string) => raw.split(/\s+/).filter(Boolean);
/** A date input gives "2026-12-01"; the deadline is the end of that day. */
const endOfDay = (date: string) => new Date(`${date}T23:59:59`);

export async function createPreciousAction(prev: HuntFormState, fd: FormData): Promise<HuntFormState> {
  const user = await requireUser("/treasure-hunt/new");
  const values = read(fd, "title", "description", "rewardAmount", "rewardCurrency", "links");
  const result = await createPrecious(await getDb(), user.id, {
    title: values.title,
    description: values.description,
    rewardAmount: Number(values.rewardAmount),
    rewardCurrency: values.rewardCurrency,
    links: linksOf(values.links),
  });
  if (result.ok && "id" in result) redirect(`/treasure-hunt/${result.id}`);
  return toState(result as Result, prev, values);
}

export async function applyAction(id: string, prev: HuntFormState, fd: FormData): Promise<HuntFormState> {
  const user = await requireUser(`/treasure-hunt/${id}`);
  const values = read(fd, "pitch", "clanId");
  return toState(await applyForPrecious(await getDb(), user.id, id, { pitch: values.pitch, clanId: values.clanId || null }), prev, values);
}

export async function assignAction(id: string, applicationId: string, reassign: boolean, prev: HuntFormState, fd: FormData): Promise<HuntFormState> {
  const user = await requireUser(`/treasure-hunt/${id}`);
  const values = read(fd, "deadline");
  const deadline = endOfDay(values.deadline);
  const db = await getDb();
  const result = reassign ? await reassignPrecious(db, user.id, id, applicationId, deadline) : await assignPrecious(db, user.id, id, applicationId, deadline);
  return toState(result, prev, values);
}

export async function reopenAction(id: string): Promise<void> {
  const user = await requireUser(`/treasure-hunt/${id}`);
  await reopenPrecious(await getDb(), user.id, id);
  refresh();
}

export async function submitWorkAction(id: string, prev: HuntFormState, fd: FormData): Promise<HuntFormState> {
  const user = await requireUser(`/treasure-hunt/${id}`);
  const values = read(fd, "body", "links");
  return toState((await submitWork(await getDb(), user.id, id, { body: values.body, links: linksOf(values.links) })) as Result, prev, values);
}

export async function acceptAction(id: string): Promise<void> {
  const user = await requireUser(`/treasure-hunt/${id}`);
  await acceptWork(await getDb(), user.id, id);
  refresh();
}

export async function sendBackAction(id: string, prev: HuntFormState, fd: FormData): Promise<HuntFormState> {
  const user = await requireUser(`/treasure-hunt/${id}`);
  const values = read(fd, "note");
  return toState(await sendBackWork(await getDb(), user.id, id, values.note), prev, values);
}

export async function starSubmissionAction(id: string, submissionId: string, star: boolean): Promise<void> {
  const user = await requireUser(`/treasure-hunt/${id}`);
  await starSubmission(await getDb(), user.id, submissionId, star);
  refresh();
}
