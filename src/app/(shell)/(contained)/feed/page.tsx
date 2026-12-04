import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import {
  ChevronDownIcon,
  ClockIcon,
  FlameIcon,
  GemIcon,
  HashIcon,
  InboxIcon,
  OrbitIcon,
  PlusIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UsersIcon,
} from "lucide-react";
import { pages } from "@/config/pages";
import { enrichProblemsForFeed } from "@/core/feed";
import { listForYou } from "@/core/follows";
import { areaValue } from "@/core/places";
import { AreaBar, emptyIn } from "@/features/feed/area-bar";
import { FeedComposerBar, SocialFeedCard } from "@/features/feed/social-feed-card";
import { Reveal } from "@/features/landing/reveal";
import { PageBody, Panel } from "@/features/page/page-body";
import { people } from "@/features/problems/labels";
import { T } from "@/i18n/t";
import { readArea } from "@/server/area";
import { getSignedInUser } from "@/server/auth";
import { signInUrl } from "@/server/auth-config";
import { cachedAreaOptions, cachedClans, cachedLatest, cachedTrending } from "@/server/cached";
import { getDb } from "@/server/db";
import { Avatar } from "@/ui/avatar";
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

const QUICK_LINKS = [
  { href: "/clans", label: "Clans", icon: UsersIcon },
  { href: "/treasure-hunt", label: "Treasure Hunt", icon: GemIcon },
  { href: "/universe", label: "Problem Universe", icon: OrbitIcon },
  { href: "/validated", label: "Validated", icon: ShieldCheckIcon },
] as const;

function parseSort(raw: unknown): FeedSort {
  if (raw === "trending" || raw === "for-you") return raw;
  return "latest";
}

function SocialFeedSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[17.5rem_minmax(0,1fr)] xl:grid-cols-[17.5rem_minmax(0,1fr)_18.5rem]">
      <div className="hidden gap-4 lg:grid">
        <Skeleton className="h-40 w-full rounded-[24px]" />
        <Skeleton className="h-52 w-full rounded-[24px]" />
      </div>
      <div className="mx-auto grid w-full max-w-[44rem] gap-5">
        <Skeleton className="h-12 w-full rounded-full lg:hidden" />
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-72 w-full rounded-[24px]" />
        ))}
      </div>
      <div className="hidden gap-4 xl:grid">
        <Skeleton className="h-64 w-full rounded-[24px]" />
      </div>
    </div>
  );
}

function FeedTopControls({ current }: { current: FeedSort }) {
  return (
    <nav
      aria-label="Feed sort"
      className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-foreground/10 bg-muted/60 p-1 lg:grid lg:rounded-2xl lg:p-1.5"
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
              "inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap transition-colors sm:h-9 sm:gap-1.5 sm:px-3.5 sm:text-sm lg:h-10 lg:justify-start lg:rounded-xl lg:px-3",
              active ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className={cn("size-3.5 sm:size-4", active && "text-brand")} aria-hidden="true" />
            <T>{tab.label}</T>
          </Link>
        );
      })}
    </nav>
  );
}

async function FeedStream({ searchParams }: { searchParams: PageProps<"/feed">["searchParams"] }) {
  await connection();
  const [params, area, viewer, db, topClans] = await Promise.all([
    searchParams,
    readArea(searchParams),
    getSignedInUser(),
    getDb(),
    cachedClans("", "", "top"),
  ]);
  const sort = parseSort(params.sort);
  const cursor = typeof params.cursor === "string" ? params.cursor : null;
  const viewerSummary = viewer ? { id: viewer.id, name: viewer.name, avatarUrl: viewer.avatarUrl } : null;

  let nextCursor: string | null = null;
  let problems: Awaited<ReturnType<typeof cachedLatest>>["problems"] = [];
  let reasonsByProblem: Map<string, string[]> | undefined;

  const needsSignInForPersonal = sort === "for-you" && !viewer;
  if (!needsSignInForPersonal) {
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
  }

  const posts = needsSignInForPersonal ? [] : await enrichProblemsForFeed(db, problems, viewer?.id ?? null, { reasonsByProblem });
  const basePath = sort === "latest" ? "/feed" : `/feed?sort=${sort}`;
  const areaParam = areaValue(area);
  const nextHref = nextCursor
    ? `/feed?cursor=${encodeURIComponent(nextCursor)}${areaParam ? `&in=${encodeURIComponent(areaParam)}` : ""}`
    : null;

  // Extract up to 8 popular tags directly from the loaded problems for quick filtering.
  const tagCounts = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.problem.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }
  const topTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name]) => name);

  const featuredClans = topClans.slice(0, 4);

  return (
    <div className="grid items-start gap-6 pb-24 lg:grid-cols-[17.5rem_minmax(0,1fr)] xl:grid-cols-[17.5rem_minmax(0,1fr)_18.5rem]">
      {/* Left rail: Feed sort, Chats shortcut, Area filter, Account card & Shortcuts */}
      <aside className="grid gap-4 lg:sticky lg:top-24">
        <FeedTopControls current={sort} />

        {sort !== "for-you" && <AreaBar area={area} basePath={basePath} />}

        <Panel className="hidden gap-4 p-5 lg:grid">
          {viewer ? (
            <Link href="/profile" className="flex items-center gap-3 rounded-xl transition-colors hover:text-brand">
              <Avatar src={viewer.avatarUrl} name={viewer.name} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{viewer.name}</p>
                <p className="truncate font-mono text-[11px] text-muted-foreground">
                  {viewer.username ? `@${viewer.username}` : "View profile"}
                </p>
              </div>
            </Link>
          ) : (
            <div className="grid gap-2">
              <p className="text-xs font-medium text-muted-foreground">Sign in to share problems, join Clans, and chat.</p>
              <Button asChild variant="brand" size="sm" className="w-full">
                <Link href={signInUrl("/feed")}>Sign in</Link>
              </Button>
            </div>
          )}

          <nav aria-label="Quick explore" className="grid gap-1 border-t border-foreground/10 pt-3">
            {QUICK_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
                >
                  <Icon className="size-4 text-brand" aria-hidden="true" />
                  <T>{item.label}</T>
                </Link>
              );
            })}
          </nav>
        </Panel>
      </aside>

      {/* Center feed stream */}
      <div className="mx-auto grid w-full max-w-[44rem] min-w-0 gap-5">
        {needsSignInForPersonal ? (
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
        ) : posts.length === 0 ? (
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

      {/* Right rail (xl+): Active Clans, Topics & Solve Together */}
      <aside className="hidden gap-4 xl:sticky xl:top-24 xl:grid">
        {featuredClans.length > 0 && (
          <Panel className="grid gap-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-display text-base font-extrabold tracking-tight lowercase">
                <T>Active Clans</T>
              </p>
              <Link href="/clans" className="text-xs font-semibold text-brand hover:underline">
                <T>All</T>
              </Link>
            </div>
            <ul className="grid gap-1.5">
              {featuredClans.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/clans/${c.slug}`}
                    className="flex items-center gap-2.5 rounded-xl px-2 py-2 transition-colors hover:bg-muted/70"
                  >
                    <Avatar src={c.avatarUrl} name={c.name} size="xs" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{c.name}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {people(c.memberCount)}
                        {c.domain ? ` · ${c.domain}` : ""}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href="/clans/new">
                <PlusIcon className="size-3.5" />
                <T>Start a Clan</T>
              </Link>
            </Button>
          </Panel>
        )}

        {topTags.length > 0 && (
          <Panel className="grid gap-3 p-5">
            <p className="font-display text-base font-extrabold tracking-tight lowercase">
              <T>Topics in feed</T>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {topTags.map((tag) => (
                <Link
                  key={tag}
                  href={`/tags/${encodeURIComponent(tag)}`}
                  className="inline-flex items-center gap-1 rounded-full border border-foreground/10 bg-muted/50 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-brand/40 hover:text-foreground"
                >
                  <HashIcon className="size-3 text-brand" aria-hidden="true" />
                  {tag}
                </Link>
              ))}
            </div>
          </Panel>
        )}

        <Panel tone="night" className="relative overflow-hidden p-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_100%_0%,rgba(124,92,255,0.45),transparent_70%)]"
          />
          <div className="relative grid gap-3">
            <h2 className="font-display text-xl font-black tracking-tight lowercase">
              <T>{pages.feedRail.solveTitle}</T>
            </h2>
            <p className="text-xs leading-relaxed text-[#f4efe9]/75">
              <T>{pages.feedRail.solveBody}</T>
            </p>
            <div className="grid gap-2 pt-1">
              <Button asChild variant="signal" size="sm">
                <Link href="/clans">
                  <UsersIcon /> <T>{pages.feedRail.clansLink}</T>
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="border-white/20 bg-white/5 text-white hover:bg-white/15">
                <Link href="/universe">
                  <OrbitIcon /> <T>{pages.feedRail.universeLink}</T>
                </Link>
              </Button>
            </div>
          </div>
        </Panel>
      </aside>
    </div>
  );
}

export default function FeedPage({ searchParams }: PageProps<"/feed">) {
  return (
    <PageBody className="max-w-[88rem] pt-18 pb-10 sm:pt-28 lg:pt-28 lg:pb-16">
      <Suspense fallback={<SocialFeedSkeleton />}>
        <FeedStream searchParams={searchParams} />
      </Suspense>
    </PageBody>
  );
}
