import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { PlusIcon } from "lucide-react";
import { landing } from "@/config/landing";
import { pages } from "@/config/pages";
import { areaValue } from "@/core/places";
import { AreaBar, emptyIn } from "@/features/feed/area-bar";
import { FeedLayout, FeedList, FeedSkeleton, FeedTabs } from "@/features/feed/feed";
import { PageBody } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";
import { T } from "@/i18n/t";
import { readArea } from "@/server/area";
import { cachedAreaOptions, cachedLatest } from "@/server/cached";
import { buttonVariants } from "@/ui/button";

export const metadata: Metadata = {
  title: "Problems",
  description: pages.problems.description,
};

async function ProblemsFeed({ searchParams }: { searchParams: PageProps<"/problems">["searchParams"] }) {
  await connection();
  const [{ cursor }, area] = await Promise.all([searchParams, readArea(searchParams)]);
  const [page] = await Promise.all([
    cachedLatest(typeof cursor === "string" ? cursor : null, areaValue(area)),
    cachedAreaOptions(),
  ]);
  return (
    <>
      <AreaBar area={area} basePath="/problems" />
      <FeedList page={page} basePath="/problems" empty={emptyIn(area, landing.latest.empty)} />
    </>
  );
}

export default function ProblemsPage({ searchParams }: PageProps<"/problems">) {
  const copy = pages.problems;
  return (
    <>
      <PageHero
        tone="brand"
        eyebrow={copy.eyebrow}
        headline={copy.headline}
        description={copy.description}
        actions={
          <Link href="/problems/new" className={buttonVariants({ variant: "signal", size: "lg" })}>
            <PlusIcon /> <T>{copy.post}</T>
          </Link>
        }
      >
        <FeedTabs current="latest" tone="dark" />
      </PageHero>
      <PageBody>
        <FeedLayout>
          <Suspense fallback={<FeedSkeleton />}>
            <ProblemsFeed searchParams={searchParams} />
          </Suspense>
        </FeedLayout>
      </PageBody>
    </>
  );
}
