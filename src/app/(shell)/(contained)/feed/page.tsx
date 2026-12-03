import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ChevronDownIcon, ClockIcon, FlameIcon, InboxIcon, MessageCircleIcon, SparklesIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { enrichProblemsForFeed } from "@/core/feed";
import { listForYou } from "@/core/follows";
import { areaValue } from "@/core/places";
import { AreaBar, emptyIn } from "@/features/feed/area-bar";
import { FeedComposerBar, SocialFeedCard } from "@/features/feed/social-feed-card";
import { Reveal } from "@/features/landing/reveal";
import { PageBody } from "@/features/page/page-body";
import { T } from "@/i18n/t";
import { readArea } from "@/server/area";
import { getSignedInUser } from "@/server/auth";
import { signInUrl } from "@/server/auth-config";
import { cachedAreaOptions, cachedLatest, cachedTrending } from "@/server/cached";
import { getDb } from "@/server/db";
import { Button } from "@/ui/button";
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
      <Skeleton className="h-12 w-full rounded-full" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-72 w-full rounded-[24px]" />
      ))}
    </div>
  );
}

function FeedTopControls({ current }: { current: FeedSort }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <nav
        aria-label="Feed sort"
        className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-foreground/10 bg-muted/60 p-1"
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
                "inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap transition-colors sm:h-9 sm:gap-1.5 sm:px-3.5 sm:text-sm",
                active ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className={cn("size-3.5 sm:size-4", active && "text-brand")} aria-hidden="true" />
              <T>{tab.label}</T>
            </Link>
          );
        })}
      </nav>

      <Button asChild variant="outline" size="sm" className="h-9 rounded-full px-3 text-xs sm:h-10 sm:px-4 sm:text-sm">
        <Link href="/chat">
          <MessageCircleIcon className="size-3.5 text-brand sm:size-4" />
          <T>Chats</T>
        </Link>
      </Button>
    </div>
  );
}

async function FeedStream({ searchParams }: { searchParams: PageProps<"/feed">["searchParams"] }) {
  await connection();
  const [params, area, viewer, db] = await Promise.all([
    searchParams,
    readArea(searchParams),
    getSignedInUser(),
    getDb(),
  ]);
  const sort = parseSort(params.sort);
  const cursor = typeof params.cursor === "string" ? params.cursor : null;
  const viewerSummary = viewer ? { id: viewer.id, name: viewer.name, avatarUrl: viewer.avatarUrl } : null;

  if (sort === "for-you" && !viewer) {
    return (
      <div className="mx-auto grid w-full max-w-[44rem] gap-5 pb-24">
        <FeedTopControls current={sort} />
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
        <FeedComposerBar viewer={null} />
      </div>
    );
  }

  let nextCursor: string | null = null;
  let problems;
  let reasonsByProblem: Map<string, string[]> | undefined;

  const areaOptPromise = sort !== "for-you" ? cachedAreaOptions() : Promise.resolve(undefined);

  if (sort === "trending") {
    const [trendingProblems] = await Promise.all([cachedTrending(areaValue(area)), areaOptPromise]);
    problems = trendingProblems;
  } else if (sort === "for-you" && viewer) {
    const [items] = await Promise.all([listForYou(db, viewer.id), areaOptPromise]);
    problems = items.map((item) => item.problem);
    reasonsByProblem = new Map(items.map((item) => [item.problem.id, item.reasons]));
  } else {
    const [page] = await Promise.all([cachedLatest(cursor, areaValue(area)), areaOptPromise]);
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
    <div className="mx-auto grid w-full max-w-[44rem] gap-5 pb-24">
      <FeedTopControls current={sort} />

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

      <FeedComposerBar viewer={viewerSummary} />
    </div>
  );
}

export default function FeedPage({ searchParams }: PageProps<"/feed">) {
  return (
    <PageBody className="pt-18 pb-10 sm:pt-28 lg:pt-28 lg:pb-16">
      <Suspense fallback={<SocialFeedSkeleton />}>
        <FeedStream searchParams={searchParams} />
      </Suspense>
    </PageBody>
  );
}
