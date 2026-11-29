"use server";

import { redirect } from "next/navigation";
import { savePicks } from "@/core/profiles";
import { requireUser } from "@/server/auth";
import { safeNextPath } from "@/server/auth-config";
import { getDb } from "@/server/db";

export type PicksFormState = { errors: Record<string, string>; skillIds: string[]; interestIds: string[]; attempt: number };

/** Where the form lives (to come back after sign-in) and where to go once the picks are saved. */
export type PicksTarget = { returnTo: string; destination: string };

export async function savePicksAction(target: PicksTarget, prev: PicksFormState, formData: FormData): Promise<PicksFormState> {
  const user = await requireUser(target.returnTo);
  const skillIds = formData.getAll("skillIds").map(String);
  const interestIds = formData.getAll("interestIds").map(String);
  const result = await savePicks(await getDb(), user.id, { skillIds, interestIds });
  if (!result.ok) return { errors: result.errors, skillIds, interestIds, attempt: prev.attempt + 1 };
  redirect(safeNextPath(target.destination));
}
