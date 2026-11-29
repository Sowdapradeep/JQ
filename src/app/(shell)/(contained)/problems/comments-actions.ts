"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { flagSafely } from "@/server/ai";
import { redirect } from "next/navigation";
import { addComment, deleteComment, editComment } from "@/core/comments";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";

/** What the comment form shows after a submit: an error with the draft kept, or a clean slate. */
export type CommentFormState = { error: string | null; draft: string; attempt: number };

export async function addCommentAction(problemId: string, prev: CommentFormState, formData: FormData): Promise<CommentFormState> {
  const user = await requireUser(`/problems/${problemId}`);
  const draft = String(formData.get("body") ?? "");
  const db = await getDb();
  const result = await addComment(db, user.id, problemId, draft);
  if (!result.ok && result.error === "not_found") redirect("/"); // the Problem is gone
  if (!result.ok) return { error: result.error, draft, attempt: prev.attempt + 1 };
  const commentId = result.comment.id;
  after(() => flagSafely(db, "comment", commentId, draft));
  refresh();
  return { error: null, draft: "", attempt: prev.attempt + 1 };
}

export async function editCommentAction(commentId: string, problemId: string, prev: CommentFormState, formData: FormData): Promise<CommentFormState> {
  const user = await requireUser(`/problems/${problemId}`);
  const draft = String(formData.get("body") ?? "");
  const result = await editComment(await getDb(), user.id, commentId, draft);
  if (!result.ok) return { error: result.error === "not_found" ? "That comment is gone." : result.error, draft, attempt: prev.attempt + 1 };
  refresh();
  return { error: null, draft: "", attempt: prev.attempt + 1 };
}

export async function deleteCommentAction(commentId: string, problemId: string): Promise<void> {
  const user = await requireUser(`/problems/${problemId}`);
  await deleteComment(await getDb(), user.id, commentId);
  refresh();
}
