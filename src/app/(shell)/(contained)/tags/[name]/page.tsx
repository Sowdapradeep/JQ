import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { pages } from "@/config/pages";
import { isFollowingTag, problemsWithTag } from "@/core/follows";
import { FeedLayout, FeedSkeleton } from "@/features/feed/feed";
import { PageBody } from "@/features/page/page-body";
import { PageHero, PageHeroSkeleton } from "@/features/page/page-hero";
import { ProblemSection } from "@/features/people/person-sections";
import { getSignedInUser } from "@/server/auth";
import { signInUrl } from "@/server/auth-config";
import { getDb } from "@/server/db";
import { buttonVariants } from "@/ui/button";
import { setFollowTagAction } from "../../people/actions";
import { FollowButton } from "../../people/follow-button";

async function TagPage({ params }: { params: PageProps<"/tags/[name]">["params"] }) {
  const viewer = await getSignedInUser();
  const { name } = await params;
  const db = await getDb();
  const found = await problemsWithTag(db, decodeURIComponent(name));
  if (!found) notFound();
  const copy = pages.tag;
  const here = `/tags/${found.tag}`;
  const following = viewer ? await isFollowingTag(db, viewer.id, found.tag) : false;

  return (
    <>
      <PageHero
        tone="glow"
        size="md"
        eyebrow={copy.eyebrow}
        title={`#${found.tag}`}
        description={
          <>
            <p>{copy.description(found.problems.length)}</p>
            <p className="mt-1 text-base opacity-80">{copy.followHint}</p>
          </>
        }
        actions={
          viewer ? (
            <FollowButton onDark following={following} toggle={setFollowTagAction.bind(null, found.tag, here)} labels={{ follow: copy.follow, following: copy.following, unfollow: pages.person.unfollow }} />
          ) : (
            <Link href={signInUrl(here)} className={buttonVariants({ variant: "signal", size: "lg" })}>
              {pages.person.signInToFollow}
            </Link>
          )
        }
      />
      <PageBody>
        <FeedLayout>
          <ProblemSection id="tag-problems" title={pages.search.problems} problems={found.problems} empty="" />
        </FeedLayout>
      </PageBody>
    </>
  );
}

export async function generateMetadata({ params }: PageProps<"/tags/[name]">): Promise<Metadata> {
  await connection();
  const { name } = await params;
  return { title: `#${decodeURIComponent(name)}` };
}

export default function Page({ params }: PageProps<"/tags/[name]">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeroSkeleton tone="glow" size="md" />
          <PageBody>
            <FeedSkeleton />
          </PageBody>
        </>
      }
    >
      <TagPage params={params} />
    </Suspense>
  );
}
