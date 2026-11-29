import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowUpRightIcon, PlusIcon, UsersRoundIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { listClans } from "@/core/clans";
import { Reveal } from "@/features/landing/reveal";
import { PageBody } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";
import { people } from "@/features/problems/labels";
import { getDb } from "@/server/db";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";
import { EmptyState } from "@/ui/layout";
import { Avatar } from "./avatar";

export const metadata: Metadata = { title: "Clans", description: pages.clans.description };

/** Tile colours and tilts cycle so a wall of Clans reads like the landing page's tiles. */
const TILES = [
  "bg-brand text-[#121110] md:-rotate-1",
  "bg-glow text-white md:rotate-1",
  "bg-[#121110] text-[#f4efe9] md:-rotate-[0.5deg] dark:bg-card dark:ring-1 dark:ring-white/10",
  "bg-signal text-[#121110] md:rotate-[0.75deg]",
];

async function ClanList() {
  await connection();
  const clans = await listClans(await getDb());
  const copy = pages.clans;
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
  );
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

export default function ClansPage() {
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
      />
      <PageBody>
        <Suspense fallback={<ClanListSkeleton />}>
          <ClanList />
        </Suspense>
      </PageBody>
    </>
  );
}
