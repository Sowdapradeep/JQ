"use server";

import { refresh } from "next/cache";
import { addLink, removeAttachment } from "@/core/attachments";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { getStorage } from "@/server/storage";

export type LinkFormState = { error: string | null; url: string; label: string; attempt: number };

export async function addLinkAction(problemId: string, prev: LinkFormState, formData: FormData): Promise<LinkFormState> {
  const user = await requireUser(`/problems/${problemId}/edit`);
  const url = String(formData.get("url") ?? "");
  const label = String(formData.get("label") ?? "");
  const result = await addLink(await getDb(), user.id, problemId, { url, label });
  if (!result.ok) return { error: result.error === "not_found" ? "Only the author can add attachments." : result.error, url, label, attempt: prev.attempt + 1 };
  refresh();
  return { error: null, url: "", label: "", attempt: prev.attempt + 1 };
}

/** Record first, then bytes: a failed byte delete leaves at worst an orphan file, never a broken link. */
export async function removeAttachmentAction(attachmentId: string, problemId: string): Promise<void> {
  const user = await requireUser(`/problems/${problemId}/edit`);
  const result = await removeAttachment(await getDb(), user.id, attachmentId);
  if (result.ok && result.storageKey) {
    await getStorage()
      .remove(result.storageKey)
      .catch((error) => console.error("Could not delete stored bytes", result.storageKey, error));
  }
  refresh();
}
