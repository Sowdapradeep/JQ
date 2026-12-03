import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowUpRightIcon, GemIcon, PlusIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { listPrecious } from "@/core/treasure-hunt";
import { Reveal } from "@/features/landing/reveal";
import { PageBody } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";
import { getDb } from "@/server/db";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { EmptyState } from "@/ui/layout";
import { T } from "@/i18n/t";
import { formatReward } from "./reward";

export const metadata: Metadata = { title: "Treasure Hunt", description: pages.hunt.description };

async function HuntList() {
  await connection();
  const hunts = await listPrecious(await getDb());
  const copy = pages.hunt;
  if (hunts.length === 0) return <EmptyState icon={<GemIcon />} title={copy.empty} description={copy.emptyBody} />;
  return (
    <ul className="grid gap-5 md:grid-cols-2">
      {hunts.map((h, i) => (
        <Reveal as="li" key={h.id} delay={Math.min(i, 5) * 60}>
          <article
            className={cn(
              "group relative flex h-full flex-col justify-between gap-6 overflow-hidden rounded-[28px] p-7 transition-all duration-500 hover:-translate-y-1",
              h.status === "completed" ? "bg-muted/70" : "bg-[#121110] text-[#f4efe9] dark:ring-1 dark:ring-white/10",
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <span className={cn("rounded-full px-3 py-1 font-mono text-[10px] tracking-wider uppercase", h.status === "open" ? "bg-signal text-signal-foreground" : "bg-white/10")}>
                <T>{copy.status[h.status]}</T>
              </span>
              <span className={cn("font-display text-3xl font-black tracking-tight", h.status === "completed" ? "text-foreground" : "text-[#ffd60a]")}>{formatReward(h.reward)}</span>
            </div>
            <div>
              <h2 className="font-display text-2xl leading-tight font-extrabold tracking-tight text-balance">
                <Link href={`/treasure-hunt/${h.id}`} className="outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring">
                  {h.title}
                </Link>
              </h2>
              <p className="mt-2 line-clamp-2 text-[15px] opacity-75">{h.description}</p>
            </div>
            <div className="flex items-center justify-between font-mono text-[11px] tracking-wider uppercase opacity-70">
              <span>
                {h.poster.name} · <T>{copy.applications(h.applications)}</T>
              </span>
              <ArrowUpRightIcon className="size-5 transition-transform duration-500 group-hover:rotate-45" aria-hidden="true" />
            </div>
          </article>
        </Reveal>
      ))}
    </ul>
  );
}

export default function TreasureHuntPage() {
  const copy = pages.hunt;
  return (
    <>
      <PageHero
        tone="gold"
        backdropImage="/images/hero-treasure.jpg"
        eyebrow={copy.eyebrow}
        headline={copy.headline}
        description={
          <>
            <p>
              <T>{copy.description}</T>
            </p>
            <p className="mt-2 text-base opacity-80">
              <T>{copy.paymentNote}</T>
            </p>
          </>
        }
        sticker={{ kind: "burst", label: "₹ $ €" }}
        actions={
          <Link href="/treasure-hunt/new" className={cn(buttonVariants({ size: "lg" }), "h-11 bg-[#ffc94d] px-5 text-sm text-[#14100a] hover:bg-[#ffd772] sm:h-14 sm:px-8 sm:text-[17px]")}>
            <PlusIcon /> <T>{copy.post}</T>
          </Link>
        }
      />
      <PageBody>
        <Suspense fallback={<div className="h-80 animate-skeleton rounded-[28px] bg-muted" aria-hidden="true" />}>
          <HuntList />
        </Suspense>
      </PageBody>
    </>
  );
}
