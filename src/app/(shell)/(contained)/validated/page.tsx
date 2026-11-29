import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ShieldCheckIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { listValidatedProblems } from "@/core/problems";
import { FeedLayout, FeedList, FeedSkeleton, FeedTabs } from "@/features/feed/feed";
import { PageBody } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";
import { people } from "@/features/problems/labels";
import { getDb } from "@/server/db";

export const metadata: Metadata = { title: "Validated", description: pages.validated.description };

async function ValidatedFeed({ searchParams }: { searchParams: PageProps<"/validated">["searchParams"] }) {
  await connection(); // per-request data; see the note on the Latest feed
  const { cursor } = await searchParams;
  const page = await listValidatedProblems(await getDb(), { cursor: typeof cursor === "string" ? cursor : null });
  const { validated_min_people: minPeople, validated_min_written: minWritten } = page.settings;
  return (
    <div className="grid gap-5">
      <div className="flex items-start gap-3 rounded-[20px] bg-success-soft px-5 py-4 text-[15px] text-success">
        <ShieldCheckIcon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        <p>
          Problems that at least {people(minPeople)} {minPeople === 1 ? "faces" : "face"}, with at least {minWritten} of
          them sharing their experience.
        </p>
      </div>
      <FeedList page={page} basePath="/validated" empty={pages.validated.empty} />
    </div>
  );
}

export default function ValidatedPage({ searchParams }: PageProps<"/validated">) {
  const copy = pages.validated;
  return (
    <>
      <PageHero tone="emerald" eyebrow={copy.eyebrow} headline={copy.headline} description={copy.description} sticker={{ kind: "smiley" }}>
        <FeedTabs current="validated" tone="dark" />
      </PageHero>
      <PageBody>
        <FeedLayout>
          <Suspense fallback={<FeedSkeleton />}>
            <ValidatedFeed searchParams={searchParams} />
          </Suspense>
        </FeedLayout>
      </PageBody>
    </>
  );
}
