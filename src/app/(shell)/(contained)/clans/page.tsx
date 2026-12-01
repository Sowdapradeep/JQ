import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowUpRightIcon, PlusIcon, SearchIcon, UsersRoundIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { Reveal } from "@/features/landing/reveal";
import { PageBody } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";
import { people } from "@/features/problems/labels";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";
import { EmptyState } from "@/ui/layout";
import { Avatar } from "./avatar";
import { cachedClans } from "@/server/cached";

export const metadata: Metadata = { title: "Clans", description: pages.clans.description };

/** Tile colours and tilts cycle so a wall of Clans reads like the landing page's tiles. */
const TILES = [
  "bg-brand text-brand-foreground md:-rotate-1", // white on light theme orange (4.7:1), dark text on dark theme orange (6.6:1)
  "bg-[#6d4dff] text-white md:rotate-1", // a deeper violet than --glow, so white text passes (5:1)
  "bg-[#121110] text-[#f4efe9] md:-rotate-[0.5deg] dark:bg-card dark:ring-1 dark:ring-white/10",
  "bg-signal text-[#121110] md:rotate-[0.75deg]",
];

type Search = PageProps<"/clans">["searchParams"];

async function readQuery(searchParams: Search) {
  const { q } = await searchParams;
  return typeof q === "string" ? q.trim().slice(0, 100) : "";
}

async function ClanList({ searchParams }: { searchParams: Search }) {
  await connection();
  const query = await readQuery(searchParams);
  const clans = await cachedClans(query);
  const copy = pages.clans;
  if (query && clans.length === 0) {
    return (
      <EmptyState
        icon={<SearchIcon />}
        title={copy.noMatchTitle(query)}
        description={copy.noMatchBody}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button asChild variant="outline">
              <Link href="/clans">{copy.clearSearch}</Link>
            </Button>
            <Button asChild variant="brand">
              <Link href="/clans/new">{copy.create}</Link>
            </Button>
          </div>
        }
      />
    );
  }
  if (clans.length === 0) {
    return (
      <EmptyState
        icon={<UsersRoundIcon />}
        title={copy.emptyTitle}
        description={copy.emptyBody}
        action={
          <Button asChild variant="brand">
            <Link href="/clans/new">{copy.create}</Link>
          </Button>
        }
      />
    );
  }
  return (
    <>
      {query && (
        <p className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-muted-foreground" role="status">
          {copy.results(clans.length, query)}
          <Link href="/clans" className="font-medium text-foreground underline decoration-brand/50 underline-offset-4 hover:decoration-brand">
            {copy.clearSearch}
          </Link>
        </p>
      )}
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {clans.map((c, i) => (
        <Reveal as="li" key={c.id} delay={Math.min(i, 5) * 70}>
          <article
            className={cn(
              "group relative flex h-full min-h-[300px] flex-col justify-between overflow-hidden rounded-[28px] p-7 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.5)] transition-all duration-500 hover:-translate-y-2 hover:rotate-0",
              TILES[i % TILES.length],
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <Avatar name={c.name} url={c.avatarUrl} size="lg" />
              <span className="rounded-full border border-current/20 px-3 py-1 font-mono text-[11px] tracking-wider uppercase">
                {people(c.memberCount)}
              </span>
            </div>
            <div className="mt-10">
              <h2 className="font-display text-[2rem] leading-[0.98] font-black tracking-tight text-balance break-words">
                <Link href={`/clans/${c.slug}`} className="outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-current">
                  {c.name}
                </Link>
              </h2>
              {c.description && <p className="mt-3 line-clamp-2 text-[15px] opacity-80">{c.description}</p>}
              <span
                aria-hidden="true"
                className="mt-6 flex size-12 items-center justify-center rounded-full bg-[#f4efe9] text-[#121110] transition-transform duration-500 group-hover:rotate-45"
              >
                <ArrowUpRightIcon className="size-5" />
              </span>
            </div>
          </article>
        </Reveal>
      ))}
    </ul>
    </>
  );
}

/** A plain GET form: works without JavaScript, and the address (/clans?q=…) can be shared. */
function ClanSearchForm({ query = "" }: { query?: string }) {
  const copy = pages.clans;
  return (
    <form action="/clans" role="search" className="flex w-full max-w-xl items-center gap-2 rounded-full bg-[#fff8f2] p-1.5 shadow-[0_10px_30px_-12px_rgba(18,17,16,0.45)]">
      <SearchIcon className="ml-3 size-5 shrink-0 text-[#121110]/50" aria-hidden="true" />
      <label htmlFor="clan-q" className="sr-only">
        {copy.searchLabel}
      </label>
      <input
        id="clan-q"
        name="q"
        type="search"
        defaultValue={query}
        placeholder={copy.searchPlaceholder}
        maxLength={100}
        className="h-11 min-w-0 flex-1 bg-transparent text-base text-[#121110] placeholder:text-[#121110]/45 focus:outline-none"
      />
      <button type="submit" className="h-11 shrink-0 rounded-full bg-[#121110] px-5 text-sm font-semibold text-[#f4efe9] hover:bg-[#121110]/85">
        {copy.searchButton}
      </button>
    </form>
  );
}

async function ClanSearch({ searchParams }: { searchParams: Search }) {
  return <ClanSearchForm query={await readQuery(searchParams)} />;
}

function ClanListSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {[0, 1, 2].map((n) => (
        <div key={n} className="h-[300px] animate-skeleton rounded-[28px] bg-muted" />
      ))}
    </div>
  );
}

export default function ClansPage({ searchParams }: PageProps<"/clans">) {
  const copy = pages.clans;
  return (
    <>
      <PageHero
        tone="brand"
        eyebrow={copy.eyebrow}
        headline={copy.headline}
        description={copy.description}
        sticker={{ kind: "smiley" }}
        actions={
          <Button asChild size="lg" className="h-14 bg-[#121110] px-8 text-[17px] text-[#f4efe9] hover:bg-[#121110]/85">
            <Link href="/clans/new">
              <PlusIcon /> {copy.create}
            </Link>
          </Button>
        }
      >
        <Suspense fallback={<ClanSearchForm />}>
          <ClanSearch searchParams={searchParams} />
        </Suspense>
      </PageHero>
      <PageBody>
        <Suspense fallback={<ClanListSkeleton />}>
          <ClanList searchParams={searchParams} />
        </Suspense>
      </PageBody>
    </>
  );
}
