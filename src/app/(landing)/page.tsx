import { Suspense } from "react";
import { connection } from "next/server";
import { landing } from "@/config/landing";
import { FeedHeader, FeedLayout, FeedList, FeedSkeleton } from "@/features/feed/feed";
import { Faq, FinalCta, Hero, IWantTo, Statement, Trust } from "@/features/landing/home-sections";
import { SITE, siteUrl } from "@/features/shell/site";
import { cachedAreaOptions, cachedHeroUniverseGraph, cachedLandingStats, cachedLatest } from "@/server/cached";
import { readArea } from "@/server/area";
import { areaValue } from "@/core/places";
import { AreaBar, emptyIn } from "@/features/feed/area-bar";

async function HeroWithUniverse() {
  await connection();
  return <Hero graph={await cachedHeroUniverseGraph()} />;
}

async function StatementWithNumbers() {
  await connection();
  return <Statement stats={await cachedLandingStats()} />;
}

async function LatestFeed({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  // Needed even though searchParams is awaited: the database driver reads the clock, and
  // without this Next.js tries to prerender the feed and reports "Date.now() while prerendering".
  await connection();
  const [{ cursor }, area] = await Promise.all([searchParams, readArea(searchParams)]);
  const [page] = await Promise.all([
    cachedLatest(typeof cursor === "string" ? cursor : null, areaValue(area)),
    cachedAreaOptions(),
  ]);
  return (
    <>
      <AreaBar area={area} basePath="/" />
      <FeedList page={page} basePath="/" empty={emptyIn(area, landing.latest.empty)} />
    </>
  );
}

/** Search engines: who we are, the site, and the FAQ (eligible for rich results). */
function StructuredData() {
  const url = siteUrl();
  const data = [
    { "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url, description: SITE.description },
    { "@context": "https://schema.org", "@type": "Organization", name: SITE.name, url, logo: `${url}/icon.svg` },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: landing.faq.items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];
  // JSON.stringify output is safe here: all values are our own config; "<" is escaped anyway.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <>
      <StructuredData />

      {/* Each data-backed section streams in on its own, so none waits for another. */}
      <Suspense fallback={<div className="m-2 h-[calc(100svh-1rem)] min-h-[520px] rounded-[24px] bg-[#03040a] sm:m-3 sm:min-h-[640px] sm:rounded-[32px]" />}>
        <HeroWithUniverse />
      </Suspense>

      <IWantTo />

      <Suspense fallback={<div className="mx-2 h-[400px] rounded-[24px] bg-[#141414] sm:mx-3 sm:h-[560px] sm:rounded-[32px]" />}>
        <StatementWithNumbers />
      </Suspense>

      <div id="latest" className="mx-auto grid w-full max-w-6xl scroll-mt-24 grid-cols-[minmax(0,1fr)] gap-6 px-3.5 py-12 sm:gap-8 sm:px-6 sm:py-24 lg:px-8">
        <FeedHeader current="latest" level={2} title={landing.latest.title} description={landing.latest.sub} />
        <FeedLayout>
          <Suspense fallback={<FeedSkeleton />}>
            <LatestFeed searchParams={searchParams} />
          </Suspense>
        </FeedLayout>
      </div>

      <Trust />
      <Faq />
      <FinalCta />
    </>
  );
}
