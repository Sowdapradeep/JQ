import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { pages } from "@/config/pages";
import { getProfilePicks, listPickOptions } from "@/core/profiles";
import { PageBody } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";
import { requireUser } from "@/server/auth";
import { safeNextPath } from "@/server/auth-config";
import { getDb } from "@/server/db";
import { savePicksAction } from "./actions";
import { PicksForm } from "./picks-form";
import { LanguageSwitcher } from "@/i18n/t";

export const metadata: Metadata = { title: "Welcome" };

async function Welcome({ searchParams }: { searchParams: PageProps<"/welcome">["searchParams"] }) {
  const { next: rawNext } = await searchParams;
  const next = safeNextPath(typeof rawNext === "string" ? rawNext : null);
  const here = `/welcome?next=${encodeURIComponent(next)}`;
  const user = await requireUser(here);
  if (user.onboardedAt) redirect(next); // nothing to do here any more; picks are edited from the profile
  const db = await getDb();
  const [options, picks] = await Promise.all([listPickOptions(db), getProfilePicks(db, user.id)]);

  return (
    <div className="grid gap-6">
      {/* First thing a new person picks: the app's language (Day 5, U10 and U27). */}
      <div className="flex flex-wrap items-center gap-3 rounded-[20px] border border-foreground/10 bg-card px-4 py-3">
        <span className="text-[15px] font-semibold">Language · மொழி · भाषा</span>
        <LanguageSwitcher className="flex flex-wrap gap-1" />
      </div>
      <p className="text-lg leading-relaxed text-muted-foreground">
        Welcome, <strong className="font-semibold text-foreground">{user.name}</strong>. You can change these any time from your profile.
      </p>
      <PicksForm
        action={savePicksAction.bind(null, { returnTo: here, destination: next })}
        options={options}
        initial={{ skillIds: picks.skills.map((s) => s.id), interestIds: picks.interests.map((i) => i.id) }}
        submitLabel="Continue"
      />
    </div>
  );
}

export default function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  const copy = pages.welcome;
  return (
    <>
      <PageHero tone="glow" size="md" eyebrow={copy.eyebrow} headline={copy.headline} description={copy.description} sticker={{ kind: "burst", label: "hi!" }} />
      <PageBody narrow>
        <Suspense fallback={<div className="h-[520px] animate-skeleton rounded-[28px] bg-muted" aria-hidden="true" />}>
          <Welcome searchParams={searchParams} />
        </Suspense>
      </PageBody>
    </>
  );
}
