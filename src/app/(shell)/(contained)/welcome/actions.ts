"use server";

import { redirect } from "next/navigation";
import type { ProfileFormState } from "@/features/profile/form-state";
import { runSaveProfile } from "@/features/profile/save-profile-action";
import { requireUser } from "@/server/auth";
import { safeNextPath } from "@/server/auth-config";

export async function saveOnboardingAction(next: string, _prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const user = await requireUser("/welcome");
  const result = await runSaveProfile(user.id, formData);
  if (!result.saved) return result;
  redirect(safeNextPath(next));
}
