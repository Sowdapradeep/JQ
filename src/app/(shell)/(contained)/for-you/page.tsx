import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { SparklesIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { listForYou, solutionsByFollowed } from "@/core/follows";
import { Panel } from "@/features/page/page-body";
import { formatAgo } from "@/features/problems/labels";
import { FeedLayout, FeedSkeleton, FeedTabs } from "@/features/feed/feed";
import { Reveal } from "@/features/landing/reveal";
import { PageBody } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";
import { ProblemCard } from "@/features/problems/problem-card";
import { getSignedInUser } from "@/server/auth";
import { signInUrl } from "@/server/auth-config";
import { getDb } from "@/server/db";
import { Button } from "@/ui/button";
import { EmptyState } from "@/ui/layout";
import { T } from "@/i18n/t";

export const metadata: Metadata = { title: "For you", robots: { index: false } };

async function ForYouFeed() {
  const copy = pages.forYou;
  const user = await getSignedInUser();
  if (!user) {
    return (
      <EmptyState
        icon={<SparklesIcon />}
        title={copy.signedOut}
        action={
          <Button asChild variant="brand">
            <Link href={signInUrl("/for-you")}>
              <T>{copy.signIn}</T>
            </Link>
          </Button>
        }
      />
    );
  }
  const db = await getDb();
  const [items, solutions] = await Promise.all([listForYou(db, user.id), solutionsByFollowed(db, user.id)]);
  if (items.length === 0 && solutions.length === 0) return <EmptyState icon={<SparklesIcon />} title={copy.empty} />;
  return (
    <div className="grid gap-5">
      {solutions.length > 0 && (
        <Panel tone="night" aria-labelledby="followed-solutions">
          <h2 id="followed-solutions" className="font-display text-xl font-black tracking-tight lowercase">
            <T>New solutions from people you follow</T>
          </h2>
          <ul className="mt-4 grid gap-3">
            {solutions.map((s) => (
              <li key={s.id}>
                <Link href={`/problems/${s.problemId}#solution-${s.id}`} className="group block rounded-2xl bg-white/5 p-4 hover:bg-white/10">
                  <span className="font-mono text-[11px] tracking-wider text-[#f4efe9]/60 uppercase">
                    {s.author.name} · {formatAgo(s.createdAt)} · on “{s.problemTitle}”
                  </span>
                  <span className="mt-1 line-clamp-2 block text-[15px] group-hover:text-[#ffd60a]">{s.body}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {items.map(({ problem, reasons }, i) => (
        <Reveal key={problem.id} delay={Math.min(i, 4) * 60} className="relative">
          {reasons[0] && (
            <span className="absolute -top-2.5 right-6 z-10 rounded-full bg-glow px-3 py-1 font-mono text-[10px] tracking-wider text-white uppercase">
              <T>{copy.reasons[reasons[0]]}</T>
            </span>
          )}
          <ProblemCard problem={problem} />
        </Reveal>
      ))}
    </div>
  );
}

export default function ForYouPage() {
  const copy = pages.forYou;
  return (
    <>
      <PageHero tone="night" eyebrow={copy.eyebrow} headline={copy.headline} description={copy.description} sticker={{ kind: "sparkle" }}>
        <FeedTabs current="for-you" tone="dark" />
      </PageHero>
      <PageBody>
        <FeedLayout>
          <Suspense fallback={<FeedSkeleton />}>
            <ForYouFeed />
          </Suspense>
        </FeedLayout>
      </PageBody>
    </>
  );
}
