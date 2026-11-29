import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { pages } from "@/config/pages";
import { listTrendingProblems, TRENDING_WINDOW_DAYS } from "@/core/trending";
import { FeedLayout, FeedList, FeedSkeleton, FeedTabs } from "@/features/feed/feed";
import { PageBody } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";
import { getDb } from "@/server/db";

export const metadata: Metadata = { title: "Trending", description: pages.trending.description(TRENDING_WINDOW_DAYS) };

async function TrendingFeed() {
  await connection(); // scores depend on the current time, so never prerender this
  const problems = await listTrendingProblems(await getDb());
  return <FeedList page={{ problems, nextCursor: null }} basePath="/trending" empty={pages.trending.empty(TRENDING_WINDOW_DAYS)} ranked />;
}

export default function TrendingPage() {
  const copy = pages.trending;
  return (
    <>
      <PageHero
        tone="night"
        eyebrow={copy.eyebrow(TRENDING_WINDOW_DAYS)}
        headline={copy.headline}
        description={copy.description(TRENDING_WINDOW_DAYS)}
        sticker={{ kind: "burst", label: copy.sticker }}
      >
        <FeedTabs current="trending" tone="dark" />
      </PageHero>
      <PageBody>
        <FeedLayout>
          <Suspense fallback={<FeedSkeleton />}>
            <TrendingFeed />
          </Suspense>
        </FeedLayout>
      </PageBody>
    </>
  );
}
