import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { pages } from "@/config/pages";
import { TRENDING_WINDOW_DAYS } from "@/core/trending";
import { FeedLayout, FeedList, FeedSkeleton, FeedTabs } from "@/features/feed/feed";
import { PageBody } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";
import { cachedTrending } from "@/server/cached";
import { readArea } from "@/server/area";
import { areaValue } from "@/core/places";
import { AreaBar, emptyIn } from "@/features/feed/area-bar";

export const metadata: Metadata = { title: "Trending", description: pages.trending.description(TRENDING_WINDOW_DAYS) };

async function TrendingFeed({ searchParams }: { searchParams: PageProps<"/trending">["searchParams"] }) {
  await connection(); // scores depend on the current time, so never prerender this
  const area = await readArea(searchParams);
  const problems = await cachedTrending(areaValue(area));
  return (
    <>
      <AreaBar area={area} basePath="/trending" />
      <FeedList page={{ problems, nextCursor: null }} basePath="/trending" empty={emptyIn(area, pages.trending.empty(TRENDING_WINDOW_DAYS))} ranked />
    </>
  );
}

export default function TrendingPage({ searchParams }: PageProps<"/trending">) {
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
            <TrendingFeed searchParams={searchParams} />
          </Suspense>
        </FeedLayout>
      </PageBody>
    </>
  );
}
