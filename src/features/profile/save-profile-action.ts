import { revalidatePath } from "next/cache";
import { saveProfile } from "@/core/profiles";
import { getDb } from "@/server/db";
import { parseProfileFormData, type ProfileFormState } from "./form-state";

export async function runSaveProfile(userId: string, formData: FormData): Promise<ProfileFormState> {
  const input = parseProfileFormData(formData);
  const result = await saveProfile(await getDb(), userId, input);
  if (!result.ok) return { errors: result.errors, values: input };

  revalidatePath("/");
  revalidatePath("/profile");
  revalidatePath("/profile/edit");
  revalidatePath(`/people/${userId}`);
  revalidatePath("/for-you");
  return { errors: {}, values: input, saved: true };
}
