"use server";

import { refresh } from "next/cache";
import { removeFile } from "@/core/files";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { getStorage } from "@/server/storage";

export type FileActionState = { error: string | null };

/** Removes the record first, then the bytes: a failed byte delete leaves at worst an orphan file, never a dangling link. */
export async function removeFileAction(fileId: string, returnTo: string): Promise<FileActionState> {
  const user = await requireUser(returnTo);
  const result = await removeFile(await getDb(), user.id, fileId);
  if (!result.ok) {
    return { error: result.error === "not_allowed" ? "Only the uploader or the Clan Owner can delete this file." : "That file is gone." };
  }
  try {
    await getStorage().remove(result.storageKey);
  } catch (error) {
    console.error("Could not delete stored bytes", result.storageKey, error);
  }
  refresh();
  return { error: null };
}
