"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { deleteSolution, proposeSolution, starSolution, unstarSolution } from "@/core/solutions";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { getStorage } from "@/server/storage";
import { flagSafely } from "@/server/ai";
import { communityChanged } from "@/server/cached";

/** What the Solution form shows after a submit. `createdId` is set after a successful post, so the form can upload the files that were picked. */
export type SolutionFormState = { errors: Record<string, string>; values: { body: string; links: string; clanId: string }; attempt: number; createdId?: string };

export async function proposeSolutionAction(problemId: string, prev: SolutionFormState, formData: FormData): Promise<SolutionFormState> {
  communityChanged(); // public feeds and counts will show this change on the next load
  const user = await requireUser(`/problems/${problemId}`);
  const values = { body: String(formData.get("body") ?? ""), links: String(formData.get("links") ?? ""), clanId: String(formData.get("clanId") ?? "") };
  const db = await getDb();
  const result = await proposeSolution(db, user.id, problemId, {
    body: values.body,
    links: values.links.split(/\s+/).filter(Boolean),
    clanId: values.clanId || null,
  });
  if (!result.ok && "reason" in result) redirect("/");
  if (!result.ok) return { errors: result.errors, values, attempt: prev.attempt + 1 };
  const solutionId = result.solutionId;
  after(() => flagSafely(db, "solution", solutionId, `${values.body} ${values.links}`));
  refresh();
  return { errors: {}, values: { body: "", links: "", clanId: values.clanId }, attempt: prev.attempt + 1, createdId: solutionId };
}

/** Star or unstar; refusals (own Solution, own Clan) simply leave things as they are. */
export async function setStarAction(solutionId: string, problemId: string, star: boolean): Promise<void> {
  communityChanged(); // public feeds and counts will show this change on the next load
  const user = await requireUser(`/problems/${problemId}`);
  const db = await getDb();
  if (star) await starSolution(db, user.id, solutionId);
  else await unstarSolution(db, user.id, solutionId);
  refresh();
}

export async function deleteSolutionAction(solutionId: string, problemId: string): Promise<void> {
  communityChanged(); // public feeds and counts will show this change on the next load
  const user = await requireUser(`/problems/${problemId}`);
  const result = await deleteSolution(await getDb(), user.id, solutionId);
  if (result.ok) {
    const storage = getStorage();
    await Promise.all(result.storageKeys.map((k) => storage.remove(k).catch((e) => console.error("Could not delete stored bytes", k, e))));
  }
  refresh();
}
