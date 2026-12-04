import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowUpRightIcon, KanbanSquareIcon, PlusIcon, SearchIcon, SparklesIcon, UsersRoundIcon } from "lucide-react";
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

/** Clean catalog card accents cycling across top indicator bars & subtle glows. */
const CATALOG_ACCENTS = [
  { bar: "bg-brand", badge: "bg-brand/15 text-brand border-brand/25", glow: "from-brand/12" },
  { bar: "bg-[#6d4dff]", badge: "bg-[#6d4dff]/15 text-[#9d8aff] border-[#6d4dff]/25", glow: "from-[#6d4dff]/12" },
  { bar: "bg-signal", badge: "bg-signal/15 text-signal border-signal/25", glow: "from-signal/12" },
  { bar: "bg-emerald-500", badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25", glow: "from-emerald-500/12" },
] as const;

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
      <ul className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {clans.map((c, i) => {
          const accent = CATALOG_ACCENTS[i % CATALOG_ACCENTS.length];
          const statsLabel =
            (c.solutionCount ?? 0) > 0
              ? `${c.solutionCount} ${c.solutionCount === 1 ? "fix" : "fixes"}`
              : (c.roomCount ?? 0) > 0
                ? `${c.roomCount} ${c.roomCount === 1 ? "room" : "rooms"}`
                : "New Clan";
          return (
            <Reveal as="li" key={c.id} delay={Math.min(i, 7) * 50}>
              <article className="group relative flex h-full min-h-[156px] flex-col overflow-hidden rounded-[18px] border border-foreground/10 bg-card shadow-[0_12px_32px_-24px_rgba(0,0,0,0.45)] transition-all duration-300 hover:-translate-y-1 hover:border-foreground/25 hover:shadow-[0_22px_48px_-24px_rgba(0,0,0,0.55)] sm:min-h-[210px] sm:rounded-[24px]">
                <div className={cn("h-1.5 w-full shrink-0", accent.bar)} aria-hidden="true" />
                <div
                  className={cn("pointer-events-none absolute inset-x-0 top-1.5 h-20 bg-gradient-to-b to-transparent opacity-70 sm:h-24", accent.glow)}
                  aria-hidden="true"
                />
                <div className="relative flex flex-1 flex-col p-3 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 sm:gap-2.5">
                      <Avatar name={c.name} url={c.avatarUrl} size="md" className="size-8 text-xs sm:size-11 sm:text-base" />
                      {ranked && (
                        <span className="rounded-md bg-muted px-1.5 py-0.5 font-display text-xs font-black tracking-tight text-foreground sm:rounded-lg sm:px-2 sm:text-sm">
                          #{i + 1}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-1.5">
                      {c.domain && (
                        <span className={cn("max-w-[5.5rem] truncate rounded-full border px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider uppercase sm:max-w-none sm:px-2.5 sm:text-[10px]", accent.badge)}>
                          {c.domain}
                        </span>
                      )}
                      <span className="rounded-full border border-foreground/12 bg-muted/60 px-1.5 py-0.5 font-mono text-[9px] font-medium tracking-wider text-muted-foreground uppercase sm:px-2.5 sm:text-[10px]">
                        <T>{people(c.memberCount)}</T>
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 flex-1 sm:mt-4">
                    <h2 className="font-display text-[14px] leading-snug font-black tracking-tight text-balance break-words transition-colors group-hover:text-brand sm:text-xl sm:leading-tight">
                      <Link
                        href={`/clans/${c.slug}`}
                        className="outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-brand"
                      >
                        {c.name}
                      </Link>
                    </h2>
                    {c.description ? (
                      <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted-foreground sm:mt-2 sm:text-sm sm:leading-relaxed">{c.description}</p>
                    ) : (
                      <p className="mt-1 line-clamp-2 text-[11px] italic text-muted-foreground/70 sm:mt-2 sm:text-sm">Collaborating to solve community problems together.</p>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-foreground/8 pt-2.5 text-[10px] sm:mt-5 sm:pt-3.5 sm:text-xs">
                    <span className="inline-flex items-center gap-1 truncate font-mono text-[9px] font-medium tracking-wider text-muted-foreground uppercase sm:gap-1.5 sm:text-[11px]">
                      {(c.solutionCount ?? 0) > 0 ? (
                        <SparklesIcon className="size-3 shrink-0 text-brand sm:size-3.5" aria-hidden="true" />
                      ) : (
                        <KanbanSquareIcon className="size-3 shrink-0 text-muted-foreground sm:size-3.5" aria-hidden="true" />
                      )}
                      {statsLabel}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-foreground transition-colors group-hover:text-brand sm:gap-1">
                      Open
                      <ArrowUpRightIcon className="size-3 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:size-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </article>
            </Reveal>
          );
        })}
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
    <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4" aria-hidden="true">
      {[0, 1, 2, 3].map((n) => (
        <div key={n} className="h-[156px] animate-skeleton rounded-[18px] bg-muted sm:h-[220px] sm:rounded-[24px]" />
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
      <PageBody className="max-w-[88rem]">
        <Suspense fallback={<ClanListSkeleton />}>
          <ClanList searchParams={searchParams} />
        </Suspense>
      </PageBody>
    </>
  );
}
