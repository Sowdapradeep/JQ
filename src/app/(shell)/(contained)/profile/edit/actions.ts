"use server";

import { redirect } from "next/navigation";
import type { ProfileFormState } from "@/features/profile/form-state";
import { runSaveProfile } from "@/features/profile/save-profile-action";
import { requireUser } from "@/server/auth";

export async function saveProfileEditAction(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const user = await requireUser("/profile/edit");
  const result = await runSaveProfile(user.id, formData);
  if (!result.saved) return result;
  redirect("/profile");
}
