import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowUpRightIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { getSettings } from "@/core/settings";
import { TRENDING_WINDOW_DAYS } from "@/core/trending";
import { Reveal } from "@/features/landing/reveal";
import { PageBody } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";
import { getDb } from "@/server/db";

export const metadata: Metadata = { title: "How it works", description: pages.methodology.description };

/** The four rules, as big numbered rows; hovering one wipes the brand colour across it. */
async function Rules() {
  await connection();
  const s = await getSettings(await getDb());
  const rules = pages.methodology.rules({
    people: s.validated_min_people,
    stories: s.validated_min_written,
    days: TRENDING_WINDOW_DAYS,
    contribution: s.trending_weight_contribution,
    room: s.trending_weight_room_opened,
  });

  return (
    <ol className="border-t border-foreground/15">
      {rules.map((rule, i) => (
        <Reveal as="li" key={rule.title} delay={i * 80} className="group relative overflow-hidden border-b border-foreground/15">
          <span
            aria-hidden="true"
            className="absolute inset-0 origin-bottom scale-y-0 bg-brand transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover:scale-y-100"
          />
          <div className="relative grid gap-4 py-10 transition-colors duration-500 group-hover:text-white sm:grid-cols-[5rem_1fr] lg:grid-cols-[6rem_1fr_1.3fr] lg:items-start lg:gap-10 lg:py-14">
            <span className="font-mono text-sm tracking-widest opacity-60">0{i + 1}</span>
            <h2 className="display text-[clamp(2rem,3.6vw,3rem)] lowercase">{rule.title}</h2>
            <div className="sm:col-start-2 lg:col-start-3">
              <p className="max-w-lg text-[17px] leading-relaxed opacity-80">{rule.body}</p>
              <p className="mt-5 inline-flex rounded-full bg-signal px-4 py-1.5 font-mono text-xs font-semibold text-signal-foreground">{rule.metric}</p>
              <Link
                href={rule.href}
                className="mt-5 flex w-fit items-center gap-1.5 font-semibold underline decoration-current/40 underline-offset-4 hover:decoration-current"
              >
                {rule.cta} <ArrowUpRightIcon className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Reveal>
      ))}
    </ol>
  );
}

export default function MethodologyPage() {
  const copy = pages.methodology;
  return (
    <>
      <PageHero tone="night" eyebrow={copy.eyebrow} headline={copy.headline} description={copy.description} sticker={{ kind: "burst", label: "easy!" }} />
      <PageBody>
        <Suspense fallback={<div className="h-[640px] animate-skeleton rounded-[28px] bg-muted" aria-hidden="true" />}>
          <Rules />
        </Suspense>
        <section id="words" aria-labelledby="words-heading" className="mt-20 scroll-mt-24">
          <h2 id="words-heading" className="display text-[clamp(2rem,3.6vw,3rem)] lowercase">
            {copy.glossaryTitle}
          </h2>
          <dl className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {copy.glossary.map((g) => (
              <div key={g.term} className="border-t border-foreground/15 pt-4">
                <dt className="font-display text-lg font-bold">{g.term}</dt>
                <dd className="mt-1 text-[15px] leading-relaxed text-muted-foreground">{g.meaning}</dd>
              </div>
            ))}
          </dl>
        </section>
      </PageBody>
    </>
  );
}
