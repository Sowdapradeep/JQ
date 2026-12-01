import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { getPulse } from "@/core/pulse";
import { PageBody } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";
import { PulseLive } from "@/features/pulse/pulse-live";
import { getDb } from "@/server/db";

export const metadata: Metadata = {
  title: "Pulse",
  description: "Watch the community live: problems posted, people who face them, fixes proposed and problems solved.",
};

async function Live() {
  await connection();
  const pulse = await getPulse(await getDb());
  // Dates cross to the browser as text.
  return (
    <PulseLive initial={{ counts: pulse.counts, events: pulse.events.map((e) => ({ ...e, at: e.at.toISOString() })), serverNow: pulse.generatedAt.getTime() }} />
  );
}

export default function PulsePage() {
  return (
    <>
      <PageHero
        tone="glow"
        size="md"
        eyebrow="Live"
        headline={{ plain: "the community's", accent: "pulse.", label: "The community's pulse" }}
        description="Everything public that happens on Connectify, as it happens: problems posted, people who face them, fixes proposed and problems solved."
      />
      <PageBody>
        <Suspense fallback={<div className="h-96 animate-skeleton rounded-[24px] bg-muted" aria-hidden="true" />}>
          <Live />
        </Suspense>
      </PageBody>
    </>
  );
}
