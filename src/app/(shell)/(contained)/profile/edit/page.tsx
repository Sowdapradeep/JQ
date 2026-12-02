import { Suspense } from "react";
import type { Metadata } from "next";
import { pages } from "@/config/pages";
import { getProfilePicks, listPickOptions } from "@/core/profiles";
import { PageBody } from "@/features/page/page-body";
import { PageHero, PageHeroSkeleton } from "@/features/page/page-hero";
import { toProfileInitialData } from "@/features/profile/form-state";
import { ProfileForm } from "@/features/profile/profile-form";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { saveProfileEditAction } from "./actions";

export const metadata: Metadata = { title: "Edit profile" };

async function EditProfileBody() {
  const user = await requireUser("/profile/edit");
  const db = await getDb();
  const [options, picks] = await Promise.all([listPickOptions(db), getProfilePicks(db, user.id)]);
  const copy = pages.profileEdit;

  return (
    <>
      <PageHero tone="brand" size="md" eyebrow={copy.eyebrow} headline={copy.headline} description={copy.description} />
      <PageBody>
        <div className="mx-auto max-w-3xl">
          <ProfileForm
            mode="edit"
            action={saveProfileEditAction}
            options={options}
            initial={toProfileInitialData(user, picks)}
          />
        </div>
      </PageBody>
    </>
  );
}

export default function EditProfilePage() {
  return (
    <Suspense fallback={<PageHeroSkeleton />}>
      <EditProfileBody />
    </Suspense>
  );
}
