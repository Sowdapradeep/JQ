import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { SearchIcon, SearchXIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { search } from "@/core/search";
import { Reveal } from "@/features/landing/reveal";
import { PageBody, SectionHeading } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";
import { people } from "@/features/problems/labels";
import { ProblemCard } from "@/features/problems/problem-card";
import { getEmbeddingProvider } from "@/server/ai";
import { getDb } from "@/server/db";
import { Button, buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { Input } from "@/ui/input";
import { EmptyState } from "@/ui/layout";
import { Avatar } from "../clans/avatar";
import { FeedSkeleton } from "@/features/feed/feed";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

async function Results({ searchParams }: { searchParams: PageProps<"/search">["searchParams"] }) {
  await connection();
  const { q } = await searchParams;
  const copy = pages.search;
  const query = typeof q === "string" ? q : "";
  if (query.trim().length < 2) return <p className="text-[15px] text-muted-foreground">{copy.start}</p>;

  const results = await search(await getDb(), getEmbeddingProvider(), query);
  const nothing = results.problems.length + results.clans.length + results.people.length === 0;
  if (nothing) {
    return (
      <EmptyState
        icon={<SearchXIcon />}
        title={copy.none(results.query)}
        description={copy.noneBody}
        action={
          <Button asChild variant="brand">
            <Link href="/problems/new">{pages.feedRail.emptyAction}</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <section aria-labelledby="search-problems">
        <SectionHeading id="search-problems">
          {copy.problems} <span className="text-muted-foreground">{results.problems.length}</span>
        </SectionHeading>
        <div className="mt-6 grid gap-5">
          {results.problems.map((hit, i) => (
            <Reveal key={hit.problem.id} delay={Math.min(i, 4) * 60} className="relative">
              {!hit.matchedWords && (
                <span className="absolute -top-2.5 right-6 z-10 rounded-full bg-glow px-3 py-1 font-mono text-[10px] tracking-wider text-white uppercase">
                  {copy.meaningOnly}
                </span>
              )}
              <ProblemCard problem={hit.problem} />
            </Reveal>
          ))}
        </div>
      </section>

      <div className="grid gap-10 lg:sticky lg:top-24">
        {results.clans.length > 0 && (
          <section aria-labelledby="search-clans">
            <SectionHeading id="search-clans" className="text-2xl">
              {copy.clans}
            </SectionHeading>
            <ul className="mt-4 grid gap-2">
              {results.clans.map((c) => (
                <li key={c.id}>
                  <Link href={`/clans/${c.slug}`} className="flex items-center gap-3 rounded-2xl bg-card p-3 ring-1 ring-foreground/10 hover:ring-brand">
                    <Avatar name={c.name} url={c.avatarUrl} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate font-display font-extrabold tracking-tight">{c.name}</span>
                      <span className="font-mono text-[11px] text-muted-foreground">{people(c.memberCount)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {results.people.length > 0 && (
          <section aria-labelledby="search-people">
            <SectionHeading id="search-people" className="text-2xl">
              {copy.people}
            </SectionHeading>
            <ul className="mt-4 grid gap-2">
              {results.people.map((p) => (
                <li key={p.id}>
                  <Link href={`/people/${p.id}`} className="flex items-center gap-3 rounded-2xl bg-card p-3 ring-1 ring-foreground/10 hover:ring-brand">
                    <Avatar name={p.name} url={p.avatarUrl} size="sm" />
                    <span className="truncate font-medium">{p.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

/** The search box. A plain GET form: works without JavaScript and every search has its own URL. */
async function SearchBox({ searchParams }: { searchParams: PageProps<"/search">["searchParams"] }) {
  const { q } = await searchParams;
  const copy = pages.search;
  return (
    <form action="/search" role="search" className="flex max-w-2xl gap-2">
      <label htmlFor="q" className="sr-only">
        {copy.button}
      </label>
      <Input
        id="q"
        name="q"
        type="search"
        defaultValue={typeof q === "string" ? q : ""}
        placeholder={copy.placeholder}
        className="h-14 rounded-full border-white/20 bg-white/10 px-6 text-lg text-white placeholder:text-white/50 focus-visible:bg-white/15"
      />
      <button className={cn(buttonVariants({ variant: "signal", size: "lg" }), "h-14 px-6")}>
        <SearchIcon aria-hidden="true" /> <span className="hidden sm:inline">{copy.button}</span>
      </button>
    </form>
  );
}

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  const copy = pages.search;
  return (
    <>
      <PageHero tone="night" size="md" eyebrow={copy.eyebrow} headline={copy.headline} description={copy.description}>
        <Suspense fallback={<div className="h-14 max-w-2xl rounded-full bg-white/10" />}>
          <SearchBox searchParams={searchParams} />
        </Suspense>
      </PageHero>
      <PageBody>
        <Suspense fallback={<FeedSkeleton />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </PageBody>
    </>
  );
}
