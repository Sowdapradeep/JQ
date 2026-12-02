"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { addComment } from "@/core/comments";
import { contribute, withdrawContribution } from "@/core/contributions";
import { flagSafely } from "@/server/ai";
import { requireUser } from "@/server/auth";
import { communityChanged } from "@/server/cached";
import { getDb } from "@/server/db";

export type ToggleFaceResult =
  | { ok: true; faced: boolean }
  | { ok: false; error: string };

export async function feedToggleFaceAction(problemId: string, currentlyFaced: boolean): Promise<ToggleFaceResult> {
  const user = await requireUser("/feed");
  const db = await getDb();

  if (currentlyFaced) {
    const removed = await withdrawContribution(db, user.id, problemId);
    if (!removed) return { ok: false, error: "Could not remove reaction." };
    communityChanged();
    revalidatePath("/feed");
    revalidatePath(`/problems/${problemId}`);
    return { ok: true, faced: false };
  }

  const result = await contribute(db, user.id, problemId, {});
  if (!result.ok) {
    const error = "reason" in result
      ? result.reason === "own_problem"
        ? "You can’t mark your own problem."
        : "Problem not found."
      : result.errors.experience;
    return { ok: false, error };
  }

  communityChanged();
  revalidatePath("/feed");
  revalidatePath(`/problems/${problemId}`);
  return { ok: true, faced: true };
}

export type FeedCommentActionResult =
  | {
      ok: true;
      comment: {
        id: string;
        body: string;
        createdAt: string;
        author: { id: string; name: string; username: string | null; avatarUrl: string | null };
      };
    }
  | { ok: false; error: string };

export async function feedAddCommentAction(problemId: string, rawBody: string): Promise<FeedCommentActionResult> {
  const user = await requireUser("/feed");
  const db = await getDb();
  const result = await addComment(db, user.id, problemId, rawBody);
  if (!result.ok) {
    return { ok: false, error: result.error === "not_found" ? "Problem not found." : result.error };
  }

  const commentId = result.comment.id;
  after(() => flagSafely(db, "comment", commentId, rawBody));
  revalidatePath("/feed");
  revalidatePath(`/problems/${problemId}`);

  return {
    ok: true,
    comment: {
      id: result.comment.id,
      body: result.comment.body,
      createdAt: result.comment.createdAt.toISOString(),
      author: {
        id: user.id,
        name: user.name,
        username: user.username ?? null,
        avatarUrl: user.avatarUrl ?? null,
      },
    },
  };
}
