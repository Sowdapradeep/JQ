"use server";

import { report } from "@/core/moderation";
import { getSignedInUser } from "@/server/auth";
import { getDb } from "@/server/db";

export type ReportState = { error: string | null; done: boolean };

/** Files a report. Signed-in people only; the queue is reviewed by admins. */
export async function reportAction(targetType: string, targetId: string, _prev: ReportState, formData: FormData): Promise<ReportState> {
  const user = await getSignedInUser();
  if (!user) return { error: "Sign in to report.", done: false };
  const result = await report(await getDb(), user.id, { targetType, targetId, reason: String(formData.get("reason") ?? "") });
  return result.ok ? { error: null, done: true } : { error: result.error, done: false };
}
