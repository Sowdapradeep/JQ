"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { contribute, withdrawContribution } from "@/core/contributions";
import { createProblem, deleteProblem, updateProblem, type ProblemInput } from "@/core/problems";
import { openRoom } from "@/core/rooms";
import { similarToDraft } from "@/core/similarity";
import { embedProblemSafely, flagSafely, getEmbeddingProvider } from "@/server/ai";
import { getSignedInUser, requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { communityChanged } from "@/server/cached";

/** What the form shows after a failed submit: the errors, plus what the person typed. */
export type FormState = { errors: Record<string, string>; values: Record<string, string>; attempt: number };

function readForm(formData: FormData): { input: ProblemInput; values: Record<string, string> } {
  const get = (k: string) => String(formData.get(k) ?? "");
  const values = {
    title: get("title"),
    description: get("description"),
    whoExperiences: get("whoExperiences"),
    workaround: get("workaround"),
    frequency: get("frequency"),
    impact: get("impact"),
    tags: get("tags"),
    reach: get("reach"),
    country: get("country"),
    place: get("place"),
  };
  return {
    values,
    input: {
      ...values,
      frequency: values.frequency as ProblemInput["frequency"],
      impact: values.impact as ProblemInput["impact"],
      tags: values.tags.split(","),
    },
  };
}

export async function createProblemAction(prev: FormState, formData: FormData): Promise<FormState> {
  communityChanged(); // public feeds and counts will show this change on the next load
  const user = await requireUser("/problems/new");
  const { input, values } = readForm(formData);
  const clanId = String(formData.get("clanId") ?? "").trim();
  const db = await getDb();
  const result = await createProblem(db, user.id, input);
  if (!result.ok) return { errors: { ...result.errors }, values: clanId ? { ...values, clanId } : values, attempt: prev.attempt + 1 };
  const id = result.problem.id;
  after(() => embedProblemSafely(db, id)); // related Problems; never delays the redirect
  after(() => flagSafely(db, "problem", id, [input.title, input.description, input.whoExperiences, input.workaround].join(" ")));
  if (clanId) {
    const room = await openRoom(db, user.id, clanId, id);
    if (room.ok) redirect(`/clans/${room.room.clanSlug}`);
  }
  redirect(`/problems/${id}?posted=1`);
}

export async function updateProblemAction(problemId: string, prev: FormState, formData: FormData): Promise<FormState> {
  communityChanged(); // public feeds and counts will show this change on the next load
  const user = await requireUser(`/problems/${problemId}/edit`);
  const { input, values } = readForm(formData);
  const db = await getDb();
  const result = await updateProblem(db, user.id, problemId, input);
  if (!result.ok && "reason" in result) redirect("/");
  if (!result.ok) return { errors: result.errors, values, attempt: prev.attempt + 1 };
  after(() => embedProblemSafely(db, problemId));
  redirect(`/problems/${problemId}`);
}

export async function deleteProblemAction(problemId: string): Promise<void> {
  communityChanged(); // public feeds and counts will show this change on the next load
  const user = await requireUser(`/problems/${problemId}/edit`);
  await deleteProblem(await getDb(), user.id, problemId);
  redirect("/");
}

/** What the "I face this too" form shows after a submit. */
export type ContributionFormState = { error: string | null; experience: string; attempt: number };

export async function contributeAction(
  problemId: string,
  prev: ContributionFormState,
  formData: FormData,
): Promise<ContributionFormState> {
  communityChanged(); // public feeds and counts will show this change on the next load
  const user = await requireUser(`/problems/${problemId}`);
  const experience = String(formData.get("experience") ?? "");
  const result = await contribute(await getDb(), user.id, problemId, { experience });
  if (!result.ok && "errors" in result) return { error: result.errors.experience, experience, attempt: prev.attempt + 1 };
  if (!result.ok && result.reason === "not_found") redirect("/");
  if (!result.ok)
    return { error: "You posted this problem, so you can't add yourself to it.", experience, attempt: prev.attempt + 1 };
  refresh();
  return { error: null, experience: "", attempt: prev.attempt + 1 };
}

export async function withdrawContributionAction(problemId: string): Promise<void> {
  communityChanged(); // public feeds and counts will show this change on the next load
  const user = await requireUser(`/problems/${problemId}`);
  await withdrawContribution(await getDb(), user.id, problemId);
  refresh();
}

/** A possible duplicate shown while someone writes a new Problem. */
export type DraftMatch = { id: string; title: string; facingCount: number; score: number };

/** Existing Problems similar to the draft being typed (debounced by the form). Signed-in only. */
export async function similarProblemsAction(title: string, description: string): Promise<DraftMatch[]> {
  if (!(await getSignedInUser())) return [];
  try {
    const matches = await similarToDraft(await getDb(), getEmbeddingProvider(), {
      title: String(title).slice(0, 200),
      description: String(description).slice(0, 2000),
    });
    return matches.map((m) => ({ id: m.problem.id, title: m.problem.title, facingCount: m.problem.facingCount, score: m.score }));
  } catch {
    return []; // suggestions are a nicety; never block posting
  }
}
