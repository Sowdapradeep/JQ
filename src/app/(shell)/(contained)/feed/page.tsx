import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ChevronDownIcon, ClockIcon, FlameIcon, InboxIcon, PlusIcon, SparklesIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { enrichProblemsForFeed } from "@/core/feed";
import { listForYou } from "@/core/follows";
import { areaValue } from "@/core/places";
import { AreaBar, emptyIn } from "@/features/feed/area-bar";
import { FeedComposerBar, SocialFeedCard } from "@/features/feed/social-feed-card";
import { Reveal } from "@/features/landing/reveal";
import { PageBody } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";
import { T } from "@/i18n/t";
import { readArea } from "@/server/area";
import { getSignedInUser } from "@/server/auth";
import { signInUrl } from "@/server/auth-config";
import { cachedLatest, cachedTrending } from "@/server/cached";
import { getDb } from "@/server/db";
import { Button, buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { EmptyState } from "@/ui/layout";
import { Skeleton } from "@/ui/skeleton";

export const metadata: Metadata = {
  title: "Feed",
  description: pages.feed.description,
};

type FeedSort = "latest" | "trending" | "for-you";

const SORT_TABS: { id: FeedSort; label: string; icon: typeof ClockIcon; href: string }[] = [
  { id: "latest", label: "Latest", icon: ClockIcon, href: "/feed" },
  { id: "trending", label: "Trending", icon: FlameIcon, href: "/feed?sort=trending" },
  { id: "for-you", label: "For you", icon: SparklesIcon, href: "/feed?sort=for-you" },
];

function parseSort(raw: unknown): FeedSort {
  if (raw === "trending" || raw === "for-you") return raw;
  return "latest";
}

function SocialFeedSkeleton() {
  return (
    <div className="mx-auto grid w-full max-w-[44rem] gap-5">
      <Skeleton className="h-[76px] w-full rounded-[24px]" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-72 w-full rounded-[24px]" />
      ))}
    </div>
  );
}

function SortTabs({ current }: { current: FeedSort }) {
  return (
    <nav
      aria-label="Feed sort"
      className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/15 bg-white/10 p-1 backdrop-blur"
    >
      {SORT_TABS.map((tab) => {
        const Icon = tab.icon;
        const active = tab.id === current;
        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold whitespace-nowrap transition-colors sm:px-4",
              active ? "bg-[#f4efe9] text-[#121110]" : "text-[#f4efe9]/75 hover:text-white",
            )}
          >
            <Icon className={cn("size-4", active && "text-brand")} aria-hidden="true" />
            <T>{tab.label}</T>
          </Link>
        );
      })}
    </nav>
  );
}

async function FeedStream({ searchParams }: { searchParams: PageProps<"/feed">["searchParams"] }) {
  await connection();
  const params = await searchParams;
  const sort = parseSort(params.sort);
  const cursor = typeof params.cursor === "string" ? params.cursor : null;
  const area = await readArea(searchParams);
  const viewer = await getSignedInUser();
  const db = await getDb();

  const viewerSummary = viewer ? { id: viewer.id, name: viewer.name, avatarUrl: viewer.avatarUrl } : null;

  if (sort === "for-you" && !viewer) {
    return (
      <div className="mx-auto grid w-full max-w-[44rem] gap-5">
        <FeedComposerBar viewer={null} />
        <EmptyState
          icon={<SparklesIcon />}
          title={pages.forYou.signedOut}
          action={
            <Button asChild variant="brand">
              <Link href={signInUrl("/feed?sort=for-you")}>
                <T>{pages.forYou.signIn}</T>
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  let nextCursor: string | null = null;
  let problems;
  let reasonsByProblem: Map<string, string[]> | undefined;

  if (sort === "trending") {
    problems = await cachedTrending(areaValue(area));
  } else if (sort === "for-you" && viewer) {
    const items = await listForYou(db, viewer.id);
    problems = items.map((item) => item.problem);
    reasonsByProblem = new Map(items.map((item) => [item.problem.id, item.reasons]));
  } else {
    const page = await cachedLatest(cursor, areaValue(area));
    problems = page.problems;
    nextCursor = page.nextCursor;
  }

  const posts = await enrichProblemsForFeed(db, problems, viewer?.id ?? null, { reasonsByProblem });
  const basePath = sort === "latest" ? "/feed" : `/feed?sort=${sort}`;
  const areaParam = areaValue(area);
  const nextHref = nextCursor
    ? `/feed?cursor=${encodeURIComponent(nextCursor)}${areaParam ? `&in=${encodeURIComponent(areaParam)}` : ""}`
    : null;

  return (
    <div className="mx-auto grid w-full max-w-[44rem] gap-5">
      <FeedComposerBar viewer={viewerSummary} />

      {sort !== "for-you" && <AreaBar area={area} basePath={basePath} />}

      {posts.length === 0 ? (
        <EmptyState
          icon={<InboxIcon />}
          title={sort === "for-you" ? pages.forYou.empty : emptyIn(area, pages.feed.empty)}
          description={pages.feedRail.emptyBody}
          action={
            <Button asChild variant="brand">
              <Link href="/problems/new">
                <T>{pages.feedRail.emptyAction}</T>
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5">
          {posts.map((post, i) => (
            <Reveal key={post.problem.id} delay={Math.min(i, 4) * 50}>
              <SocialFeedCard
                post={post}
                viewer={viewerSummary}
                rank={sort === "trending" ? i + 1 : undefined}
              />
            </Reveal>
          ))}
          {nextHref && (
            <Button asChild variant="outline" size="lg" className="mt-1 w-full">
              <Link href={nextHref}>
                <T>Load more posts</T> <ChevronDownIcon />
              </Link>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

async function HeroTabs({ searchParams }: { searchParams: PageProps<"/feed">["searchParams"] }) {
  const params = await searchParams;
  return <SortTabs current={parseSort(params.sort)} />;
}

export default function FeedPage({ searchParams }: PageProps<"/feed">) {
  const copy = pages.feed;
  return (
    <>
      <PageHero
        tone="night"
        eyebrow={copy.eyebrow}
        headline={copy.headline}
        description={copy.description}
        actions={
          <Link href="/problems/new" className={buttonVariants({ variant: "signal", size: "lg" })}>
            <PlusIcon /> <T>{copy.composerAction}</T>
          </Link>
        }
      >
        <Suspense fallback={<SortTabs current="latest" />}>
          <HeroTabs searchParams={searchParams} />
        </Suspense>
      </PageHero>
      <PageBody>
        <Suspense fallback={<SocialFeedSkeleton />}>
          <FeedStream searchParams={searchParams} />
        </Suspense>
      </PageBody>
    </>
  );
}
