import Link from "next/link";
import { ArrowRightIcon, ChevronDownIcon, ClockIcon, FlameIcon, InboxIcon, OrbitIcon, ShieldCheckIcon, SparklesIcon, UsersIcon } from "lucide-react";
import { pages } from "@/config/pages";
import type { FeedPage } from "@/core/problems";
import { Reveal } from "@/features/landing/reveal";
import { Panel } from "@/features/page/page-body";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";
import { EmptyState } from "@/ui/layout";
import { ProblemCard, ProblemCardSkeleton } from "@/features/problems/problem-card";
import { T } from "@/i18n/t";

const TABS = [
  { id: "for-you", label: "For you", href: "/for-you", icon: SparklesIcon },
  { id: "latest", label: "Latest", href: "/", icon: ClockIcon },
  { id: "trending", label: "Trending", href: "/trending", icon: FlameIcon },
  { id: "validated", label: "Validated", href: "/validated", icon: ShieldCheckIcon },
] as const;

export type FeedTab = (typeof TABS)[number]["id"];

/** Segmented control switching between the three public feeds. `tone="dark"` sits on a hero. */
export function FeedTabs({ current, className, tone = "light" }: { current: FeedTab; className?: string; tone?: "light" | "dark" }) {
  return (
    <nav
      aria-label="Feed"
      className={cn(
        "inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full p-1",
        tone === "light" ? "bg-muted" : "border border-white/15 bg-white/10 backdrop-blur",
        className,
      )}
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const active = tab.id === current;
        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold whitespace-nowrap transition-colors sm:px-4",
              tone === "light" &&
                (active ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"),
              tone === "dark" && (active ? "bg-[#f4efe9] text-[#121110]" : "text-[#f4efe9]/75 hover:text-white"),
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

/** Title row for the feed section on the home page: heading + description, tabs on the right. */
export function FeedHeader({
  title,
  description,
  current,
  level = 1,
}: {
  title: string;
  description: React.ReactNode;
  current: FeedTab;
  /** 2 when the feed is a section of a page that already has its own <h1> (the home page). */
  level?: 1 | 2;
}) {
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <header className="flex flex-col gap-5 border-b border-foreground/15 pb-8 md:flex-row md:items-end md:justify-between">
      <div className="grid gap-3">
        <Heading className="display text-[clamp(2.1rem,3.8vw,3.25rem)] lowercase">{title}</Heading>
        <p className="max-w-xl text-[17px] text-muted-foreground text-pretty">{description}</p>
      </div>
      <FeedTabs current={current} className="self-start md:self-auto" />
    </header>
  );
}

/** Two-column feed body: the list, and a rail that explains how the community works. */
export function FeedLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0">{children}</div>
      <FeedRail />
    </div>
  );
}

/** One page of a feed, with a link to the next (older) page. `ranked` numbers the cards (Trending). */
export function FeedList({ page, basePath, empty, ranked }: { page: FeedPage; basePath: string; empty: string; ranked?: boolean }) {
  const copy = pages.feedRail;
  if (page.problems.length === 0) {
    return (
      <EmptyState
        icon={<InboxIcon />}
        title={empty}
        description={copy.emptyBody}
        action={
          <Button asChild variant="brand">
            <Link href="/problems/new">{copy.emptyAction}</Link>
          </Button>
        }
      />
    );
  }
  return (
    <div className="grid gap-5">
      {page.problems.map((p, i) => (
        <Reveal key={p.id} delay={Math.min(i, 4) * 60}>
          <ProblemCard problem={p} rank={ranked ? i + 1 : undefined} />
        </Reveal>
      ))}
      {page.nextCursor && (
        <Button asChild variant="outline" size="lg" className="mt-2 w-full">
          <Link href={`${basePath}?cursor=${page.nextCursor}`}>
            {copy.older} <ChevronDownIcon />
          </Link>
        </Button>
      )}
    </div>
  );
}

export function FeedSkeleton() {
  return (
    <div className="grid gap-5">
      {[0, 1, 2].map((n) => (
        <ProblemCardSkeleton key={n} />
      ))}
    </div>
  );
}

const HOW_ICONS = [InboxIcon, UsersIcon, ShieldCheckIcon];

function FeedRail() {
  const copy = pages.feedRail;
  return (
    <aside className="grid gap-5 lg:sticky lg:top-24">
      <Panel className="p-6 sm:p-7">
        <h2 className="font-display text-xl font-black tracking-tight">{copy.howTitle}</h2>
        <ol className="mt-5 grid gap-4 text-[15px] text-muted-foreground">
          {copy.how.map((text, i) => {
            const Icon = HOW_ICONS[i % HOW_ICONS.length];
            return (
              <li key={text} className="flex gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="pt-1">{text}</span>
              </li>
            );
          })}
        </ol>
        <Link
          href="/methodology"
          className="mt-5 inline-flex items-center gap-1.5 font-medium underline decoration-brand/50 underline-offset-4 hover:decoration-brand"
        >
          <T>{copy.rulesLink}</T> <ArrowRightIcon className="size-4" />
        </Link>
        <Link
          href="/methodology#words"
          className="mt-2 flex items-center gap-1.5 text-[15px] text-muted-foreground underline decoration-foreground/20 underline-offset-4 hover:text-foreground"
        >
          <T>What do Clan, Room and Survivor mean?</T> <ArrowRightIcon className="size-4" />
        </Link>
      </Panel>

      <Panel tone="night" className="relative overflow-hidden p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_100%_0%,rgba(124,92,255,0.45),transparent_70%)]"
        />
        <div className="relative">
          <h2 className="font-display text-2xl font-black tracking-tight lowercase">{copy.solveTitle}</h2>
          <p className="mt-2 text-[15px] text-[#f4efe9]/75">{copy.solveBody}</p>
          <div className="mt-5 grid gap-2">
            <Button asChild variant="signal">
              <Link href="/clans">
                <UsersIcon /> {copy.clansLink}
              </Link>
            </Button>
            <Button asChild variant="outline" className="border-white/20 bg-white/5 text-white hover:bg-white/15">
              <Link href="/universe">
                <OrbitIcon /> {copy.universeLink}
              </Link>
            </Button>
          </div>
        </div>
      </Panel>
    </aside>
  );
}
