import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { getProfilePicks, listPickOptions } from "@/core/profiles";
import { PageBody } from "@/features/page/page-body";
import { heroChip, PageHero } from "@/features/page/page-hero";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { savePicksAction } from "../../welcome/actions";
import { PicksForm } from "../../welcome/picks-form";

export const metadata: Metadata = { title: "Your skills and interests" };

async function EditPicks() {
  const user = await requireUser("/profile/edit");
  const db = await getDb();
  const [options, picks] = await Promise.all([listPickOptions(db), getProfilePicks(db, user.id)]);
  return (
    <PicksForm
      action={savePicksAction.bind(null, { returnTo: "/profile/edit", destination: "/profile" })}
      options={options}
      initial={{ skillIds: picks.skills.map((s) => s.id), interestIds: picks.interests.map((i) => i.id) }}
      submitLabel="Save changes"
    />
  );
}

export default function EditProfilePage() {
  const copy = pages.profileEdit;
  return (
    <>
      <PageHero
        tone="brand"
        size="md"
        top={
          <Link href="/profile" className={heroChip}>
            <ArrowLeftIcon className="size-3.5" aria-hidden="true" /> Profile
          </Link>
        }
        eyebrow={copy.eyebrow}
        headline={copy.headline}
        description={copy.description}
      />
      <PageBody narrow>
        <Suspense fallback={<div className="h-[520px] animate-skeleton rounded-[28px] bg-muted" aria-hidden="true" />}>
          <EditPicks />
        </Suspense>
      </PageBody>
    </>
  );
}
