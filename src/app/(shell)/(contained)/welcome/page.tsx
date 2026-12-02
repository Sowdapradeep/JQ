import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { pages } from "@/config/pages";
import { getProfilePicks, listPickOptions } from "@/core/profiles";
import { PageBody } from "@/features/page/page-body";
import { PageHero, PageHeroSkeleton } from "@/features/page/page-hero";
import { toProfileInitialData } from "@/features/profile/form-state";
import { ProfileForm } from "@/features/profile/profile-form";
import { LanguageSwitcher } from "@/i18n/t";
import { requireUser } from "@/server/auth";
import { safeNextPath, welcomeUrl } from "@/server/auth-config";
import { getDb } from "@/server/db";
import { saveOnboardingAction } from "./actions";

export const metadata: Metadata = { title: "Welcome" };

async function WelcomeBody({ searchParams }: { searchParams: PageProps<"/welcome">["searchParams"] }) {
  const { next: raw } = await searchParams;
  const next = safeNextPath(typeof raw === "string" ? raw : null);
  const here = welcomeUrl(next);
  const user = await requireUser(here);
  if (user.onboardingComplete) redirect(next);

  const db = await getDb();
  const [options, picks] = await Promise.all([listPickOptions(db), getProfilePicks(db, user.id)]);
  const copy = pages.welcome;

  return (
    <>
      <PageHero
        tone="glow"
        size="md"
        eyebrow={copy.eyebrow}
        headline={copy.headline}
        description={
          <>
            <p className="text-[17px] leading-relaxed text-white/90 text-pretty sm:text-[19px]">{copy.description}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="font-mono text-[11px] tracking-[0.14em] text-white/75 uppercase">Language</span>
              <LanguageSwitcher onDark className="flex flex-wrap gap-1" />
            </div>
          </>
        }
      />
      <PageBody>
        <div className="mx-auto max-w-3xl">
          <ProfileForm
            mode="onboarding"
            action={saveOnboardingAction.bind(null, next)}
            options={options}
            initial={toProfileInitialData(user, picks)}
          />
        </div>
      </PageBody>
    </>
  );
}

export default function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  return (
    <Suspense fallback={<PageHeroSkeleton />}>
      <WelcomeBody searchParams={searchParams} />
    </Suspense>
  );
}
