import { Suspense } from "react";
import { connection } from "next/server";
import { landing } from "@/config/landing";
import { listLatestProblems } from "@/core/problems";
import { listTrendingProblems } from "@/core/trending";
import { getUniverseGraph } from "@/core/universe";
import { FeedHeader, FeedLayout, FeedList, FeedSkeleton } from "@/features/feed/feed";
import { Faq, FinalCta, Hero, HowItWorks, IWantTo, Statement, TrendingRow, Trust } from "@/features/landing/home-sections";
import { SITE, siteUrl } from "@/features/shell/site";
import { getDb } from "@/server/db";

async function HeroWithUniverse() {
  await connection();
  return <Hero graph={await getUniverseGraph(await getDb())} />;
}

async function Trending() {
  await connection();
  const problems = await listTrendingProblems(await getDb());
  return <TrendingRow problems={problems.slice(0, 10)} />;
}

async function StatementWithNumbers() {
  await connection();
  return <Statement graph={await getUniverseGraph(await getDb())} />;
}

async function LatestFeed({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  // Needed even though searchParams is awaited: the database driver reads the clock, and
  // without this Next.js tries to prerender the feed and reports "Date.now() while prerendering".
  await connection();
  const { cursor } = await searchParams;
  const page = await listLatestProblems(await getDb(), { cursor: typeof cursor === "string" ? cursor : null });
  return <FeedList page={page} basePath="/" empty={landing.latest.empty} />;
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
      <Suspense fallback={<div className="m-2 h-[calc(100svh-1rem)] min-h-[640px] rounded-[32px] bg-[#03040a] sm:m-3" />}>
        <HeroWithUniverse />
      </Suspense>

      <IWantTo />

      <Suspense fallback={null}>
        <Trending />
      </Suspense>

      <Suspense fallback={<div className="mx-2 h-[560px] rounded-[32px] bg-[#141414] sm:mx-3" />}>
        <StatementWithNumbers />
      </Suspense>

      <HowItWorks />

      <div id="latest" className="mx-auto grid w-full max-w-6xl scroll-mt-24 gap-8 px-4 py-24 sm:px-6 lg:px-8">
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
