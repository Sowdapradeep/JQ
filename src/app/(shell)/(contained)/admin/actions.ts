"use server";

import { refresh } from "next/cache";
import { changeSetting, setVerified } from "@/core/admin";
import { resolveReport, unsuspend, type ResolveAction } from "@/core/moderation";
import { addPickOption, removePickOption, type PickKind } from "@/core/admin";
import { addInvite, removeInvite } from "@/core/invites";
import { requireAdmin } from "@/server/auth";
import { getDb } from "@/server/db";
import { communityChanged } from "@/server/cached";

export async function setVerifiedAction(userId: string, verified: boolean): Promise<void> {
  communityChanged(); // public feeds and counts will show this change on the next load
  const admin = await requireAdmin("/admin");
  await setVerified(await getDb(), admin.id, userId, verified);
  refresh();
}

export type SettingFormState = { error: string | null; saved: boolean; value: string; attempt: number };

/** Saves one setting from its own small form. */
export async function changeSettingAction(key: string, prev: SettingFormState, formData: FormData): Promise<SettingFormState> {
  communityChanged(); // public feeds and counts will show this change on the next load
  const admin = await requireAdmin("/admin/settings");
  const raw = String(formData.get("value") ?? "").trim();
  const result = await changeSetting(await getDb(), admin.id, key, raw === "" ? NaN : Number(raw));
  if (!result.ok) return { error: "error" in result ? result.error : "Not allowed.", saved: false, value: raw, attempt: prev.attempt + 1 };
  refresh();
  return { error: null, saved: true, value: raw, attempt: prev.attempt + 1 };
}

/** Resolves one report in the queue (hide, warn with a message, suspend, unverify or dismiss). */
export async function resolveReportAction(reportId: string, action: ResolveAction, formData: FormData): Promise<void> {
  communityChanged(); // public feeds and counts will show this change on the next load
  const admin = await requireAdmin("/admin/reports");
  await resolveReport(await getDb(), admin.id, reportId, action, String(formData.get("message") ?? ""));
  refresh();
}

export async function unsuspendAction(userId: string): Promise<void> {
  const admin = await requireAdmin("/admin");
  await unsuspend(await getDb(), admin.id, userId);
  refresh();
}

export async function addInviteAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin("/admin");
  await addInvite(await getDb(), admin.id, String(formData.get("email") ?? ""));
  refresh();
}

export async function removeInviteAction(email: string): Promise<void> {
  const admin = await requireAdmin("/admin");
  await removeInvite(await getDb(), admin.id, email);
  refresh();
}

export async function addPickAction(kind: PickKind, formData: FormData): Promise<void> {
  const admin = await requireAdmin("/admin");
  await addPickOption(await getDb(), admin.id, kind, String(formData.get("name") ?? ""));
  refresh();
}

export async function removePickAction(kind: PickKind, id: string): Promise<void> {
  const admin = await requireAdmin("/admin");
  await removePickOption(await getDb(), admin.id, kind, id);
  refresh();
}
