import { Suspense } from "react";
import type { Metadata } from "next";
import { pages } from "@/config/pages";
import { Reveal } from "@/features/landing/reveal";
import { PageBody, Panel } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";
import { requireUser } from "@/server/auth";
import { createProblemAction } from "../actions";
import { NEW_PROBLEM_DRAFT, ProblemForm } from "../problem-form";

export const metadata: Metadata = { title: "Post a problem" };

async function SignedInForm({ searchParams }: { searchParams: PageProps<"/problems/new">["searchParams"] }) {
  const [, query] = await Promise.all([requireUser("/problems/new"), searchParams]);
  const clanId = typeof query.clan === "string" ? query.clan.trim() : "";
  return (
    <ProblemForm
      action={createProblemAction}
      initial={clanId ? { clanId } : undefined}
      submitLabel="Post problem"
      suggestDuplicates
      draftKey={NEW_PROBLEM_DRAFT}
    />
  );
}

export default function NewProblemPage({ searchParams }: PageProps<"/problems/new">) {
  const copy = pages.newProblem;
  return (
    <>
      <PageHero tone="signal" size="md" eyebrow={copy.eyebrow} headline={copy.headline} description={copy.description} sticker={{ kind: "smiley" }} />
      <PageBody className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <Suspense fallback={<div className="h-[720px] animate-skeleton rounded-[28px] bg-muted" aria-hidden="true" />}>
          <SignedInForm searchParams={searchParams} />
        </Suspense>
        <Panel as="aside" tone="night" className="lg:sticky lg:top-24">
          <h2 className="font-display text-2xl font-black tracking-tight lowercase">{copy.tipsTitle}</h2>
          <ol className="mt-6 grid gap-6">
            {copy.tips.map((tip, i) => (
              <Reveal as="li" key={tip.title} delay={i * 90} className="grid grid-cols-[2.25rem_1fr] gap-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-signal font-display font-black text-signal-foreground">
                  {i + 1}
                </span>
                <span>
                  <span className="block font-semibold">{tip.title}</span>
                  <span className="mt-1 block text-[15px] text-[#f4efe9]/70">{tip.body}</span>
                </span>
              </Reveal>
            ))}
          </ol>
        </Panel>
      </PageBody>
    </>
  );
}
