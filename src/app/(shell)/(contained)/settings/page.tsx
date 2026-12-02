import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { pages } from "@/config/pages";
import { getSettings } from "@/core/settings";
import { Panel, PageBody, SectionHeading } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";
import { getDb } from "@/server/db";
import { T } from "@/i18n/t";
import { SettingsPanel } from "./settings-panel";

export const metadata: Metadata = { title: "Settings" };

async function CommunityRules() {
  await connection();
  const s = await getSettings(await getDb());
  const copy = pages.settings;
  const rules = [
    { label: copy.rules.people, value: s.validated_min_people },
    { label: copy.rules.stories, value: s.validated_min_written },
    { label: copy.rules.contribution, value: s.trending_weight_contribution },
    { label: copy.rules.room, value: s.trending_weight_room_opened },
  ];
  return (
    <Panel tone="night" aria-labelledby="rules-heading">
      <SectionHeading id="rules-heading" className="lowercase">
        <T>{copy.rulesTitle}</T>
      </SectionHeading>
      <p className="mt-2 text-[15px] text-[#f4efe9]/70">
        <T>{copy.rulesBody}</T>
      </p>
      <dl className="mt-8 grid gap-6 sm:grid-cols-2">
        {rules.map((r) => (
          <div key={r.label} className="flex flex-col-reverse gap-1 border-t border-white/10 pt-4">
            <dt className="text-sm text-[#f4efe9]/70">
              <T>{r.label}</T>
            </dt>
            <dd className="display text-[3.5rem] text-[#ffd60a] tabular-nums">{r.value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

export default function SettingsPage() {
  const copy = pages.settings;
  return (
    <>
      <PageHero tone="signal" size="md" eyebrow={copy.eyebrow} headline={copy.headline} description={copy.description} />
      <PageBody narrow className="grid gap-8">
        <SettingsPanel />
        <Suspense fallback={<div className="h-80 animate-skeleton rounded-[28px] bg-muted" aria-hidden="true" />}>
          <CommunityRules />
        </Suspense>
      </PageBody>
    </>
  );
}
