import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowUpRightIcon, PlusIcon, SearchIcon, UsersRoundIcon } from "lucide-react";
import { pages } from "@/config/pages";
import type { ClanSort } from "@/core/clans";
import { Reveal } from "@/features/landing/reveal";
import { PageBody } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";
import { people } from "@/features/problems/labels";
import { T } from "@/i18n/t";
import { cachedClanDomains, cachedClans } from "@/server/cached";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";
import { EmptyState } from "@/ui/layout";
import { Avatar } from "./avatar";
import { ClanSearchForm } from "./clan-search-form";

export const metadata: Metadata = { title: "Clans", description: pages.clans.description };

/** Tile colours and tilts cycle so a wall of Clans reads like the landing page's tiles. */
const TILES = [
  "bg-brand text-brand-foreground md:-rotate-1",
  "bg-[#6d4dff] text-white md:rotate-1",
  "bg-[#121110] text-[#f4efe9] md:-rotate-[0.5deg] dark:bg-card dark:ring-1 dark:ring-white/10",
  "bg-signal text-[#121110] md:rotate-[0.75deg]",
];

type Search = PageProps<"/clans">["searchParams"];

async function readFilters(searchParams: Search): Promise<{ query: string; domain: string; sort: ClanSort }> {
  const { q, domain: rawDomain, sort: rawSort } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 100) : "";
  const domain = typeof rawDomain === "string" ? rawDomain.trim().slice(0, 60) : "";
  const sort: ClanSort = rawSort === "top" || rawSort === "trending" ? rawSort : "all";
  return { query, domain, sort };
}

async function ClanList({ searchParams }: { searchParams: Search }) {
  await connection();
  const { query, domain, sort } = await readFilters(searchParams);
  const clans = await cachedClans(query, domain, sort);
  const copy = pages.clans;
  const hasFilter = Boolean(query || domain);
  const ranked = sort === "top" || sort === "trending";

  if (hasFilter && clans.length === 0) {
    const label = [query, domain].filter(Boolean).join(" · ");
    return (
      <EmptyState
        icon={<SearchIcon />}
        title={copy.noMatchTitle(label)}
        description={copy.noMatchBody}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button asChild variant="outline">
              <Link href="/clans">
                <T>{copy.clearSearch}</T>
              </Link>
            </Button>
            <Button asChild variant="brand">
              <Link href="/clans/new">
                <T>{copy.create}</T>
              </Link>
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
            <Link href="/clans/new">
              <T>{copy.create}</T>
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <>
      {hasFilter && (
        <p className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-muted-foreground" role="status">
          <span>
            {copy.results(clans.length, [query, domain && `domain:${domain}`].filter(Boolean).join(" · "))}
          </span>
          <Link href="/clans" className="font-medium text-foreground underline decoration-brand/50 underline-offset-4 hover:decoration-brand">
            <T>{copy.clearSearch}</T>
          </Link>
        </p>
      )}
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {clans.map((c, i) => (
          <Reveal as="li" key={c.id} delay={Math.min(i, 5) * 70}>
            <article
              className={cn(
                "group relative flex h-full min-h-[220px] flex-col justify-between overflow-hidden rounded-[22px] p-5 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.5)] transition-all duration-500 hover:-translate-y-2 hover:rotate-0 sm:min-h-[300px] sm:rounded-[28px] sm:p-7",
                TILES[i % TILES.length],
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar name={c.name} url={c.avatarUrl} size="lg" />
                  {ranked && (
                    <span className="font-display text-2xl font-black tracking-tight opacity-75">#{i + 1}</span>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <span className="rounded-full border border-current/20 px-3 py-1 font-mono text-[11px] tracking-wider uppercase">
                    <T>{people(c.memberCount)}</T>
                  </span>
                  {c.domain && (
                    <span className="rounded-full bg-current/10 px-2.5 py-0.5 font-mono text-[10px] tracking-wider uppercase">
                      {c.domain}
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-6 sm:mt-10">
                <h2 className="font-display text-[1.45rem] leading-[1.04] font-black tracking-tight text-balance break-words sm:text-[2rem] sm:leading-[0.98]">
                  <Link href={`/clans/${c.slug}`} className="outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-current">
                    {c.name}
                  </Link>
                </h2>
                {c.description && <p className="mt-2.5 line-clamp-2 text-sm opacity-80 sm:mt-3 sm:text-[15px]">{c.description}</p>}
                <div className="mt-5 flex items-center justify-between sm:mt-6">
                  <span
                    aria-hidden="true"
                    className="flex size-10 items-center justify-center rounded-full bg-[#f4efe9] text-[#121110] transition-transform duration-500 group-hover:rotate-45 sm:size-12"
                  >
                    <ArrowUpRightIcon className="size-4 sm:size-5" />
                  </span>
                  {((c.solutionCount ?? 0) > 0 || (c.roomCount ?? 0) > 0) && (
                    <span className="font-mono text-[11px] tracking-wider uppercase opacity-75">
                      {(c.solutionCount ?? 0) > 0 ? `${c.solutionCount} fixes` : `${c.roomCount} rooms`}
                    </span>
                  )}
                </div>
              </div>
            </article>
          </Reveal>
        ))}
      </ul>
    </>
  );
}

async function ClanSearch({ searchParams }: { searchParams: Search }) {
  await connection();
  const [{ query, domain, sort }, domains] = await Promise.all([readFilters(searchParams), cachedClanDomains()]);
  return <ClanSearchForm query={query} domain={domain} sort={sort} domains={domains} />;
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
        tone="clan"
        backdropImage="/images/hero-clans.jpg"
        eyebrow={copy.eyebrow}
        headline={copy.headline}
        description={copy.description}
        sticker={{ kind: "smiley" }}
        actions={
          <Button asChild variant="signal" size="lg" className="h-11 px-5 text-sm sm:h-14 sm:px-8 sm:text-[17px]">
            <Link href="/clans/new">
              <PlusIcon /> <T>{copy.create}</T>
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
