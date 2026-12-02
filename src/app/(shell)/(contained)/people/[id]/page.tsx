import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { pages } from "@/config/pages";
import { clansOf } from "@/core/clans";
import { getFollowInfo, getPerson, isFollowing, problemsByAuthor, problemsFacedBy } from "@/core/follows";
import { getProfilePicks } from "@/core/profiles";
import { Panel, PageBody } from "@/features/page/page-body";
import { PageHero, PageHeroSkeleton } from "@/features/page/page-hero";
import { PeopleList, ProblemSection, TagChips } from "@/features/people/person-sections";
import { getSignedInUser } from "@/server/auth";
import { signInUrl } from "@/server/auth-config";
import { getDb } from "@/server/db";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { Avatar } from "../../clans/avatar";
import { setFollowUserAction } from "../actions";
import { FollowButton } from "../follow-button";
import { VerifiedLabel } from "@/features/people/verified";
import { TreasuryPanel } from "@/features/people/treasury-panel";
import { getTreasury } from "@/core/treasury";
import { ReportButton } from "@/features/moderation/report-button";
import { ProfileCareerPanels } from "@/features/profile/profile-details-panels";

async function PersonPage({ params }: { params: PageProps<"/people/[id]">["params"] }) {
  const viewer = await getSignedInUser(); // also marks this as per-request
  const { id } = await params;
  const db = await getDb();
  const person = await getPerson(db, id);
  if (!person) notFound();
  const here = `/people/${person.id}`;
  const copy = pages.person;
  const [posted, faced, follow, clans, picks, following, treasury] = await Promise.all([
    problemsByAuthor(db, person.id),
    problemsFacedBy(db, person.id),
    getFollowInfo(db, person.id),
    clansOf(db, person.id),
    getProfilePicks(db, person.id),
    viewer ? isFollowing(db, viewer.id, person.id) : Promise.resolve(false),
    getTreasury(db, { userId: person.id }),
  ]);
  const isMe = viewer?.id === person.id;

  return (
    <>
      <PageHero
        tone="night"
        eyebrow={person.verifiedAt ? <VerifiedLabel /> : copy.eyebrow}
        title={person.name}
        description={
          <div className="grid gap-1">
            {person.username && (
              <p className="font-mono text-base font-medium text-[#ff6a3d]">@{person.username}</p>
            )}
            <p className="font-mono text-sm tracking-wide uppercase opacity-80">
              {copy.followers(follow.followers.length)} · {copy.followingCount(follow.following.length)}
            </p>
          </div>
        }
        actions={
          isMe ? (
            <Link href="/profile" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "border-white/20 bg-white/5 text-white hover:bg-white/15")}>
              {pages.profile.eyebrow}
            </Link>
          ) : viewer ? (
            <>
            <ReportButton targetType="user" targetId={person.id} onDark />
            <FollowButton
              onDark
              following={following}
              toggle={setFollowUserAction.bind(null, person.id, here)}
              labels={{ follow: copy.follow, following: copy.following, unfollow: copy.unfollow }} // plain strings only: the copy also holds functions, which can't cross to the browser
            />
            </>
          ) : (
            <Link href={signInUrl(here)} className={buttonVariants({ variant: "signal", size: "lg" })}>
              {copy.signInToFollow}
            </Link>
          )
        }
        aside={
          <div className="flex lg:justify-end">
            <Avatar name={person.name} url={person.avatarUrl} size="xl" className="-rotate-6 shadow-[0_20px_60px_-20px_rgba(124,92,255,0.8)]" />
          </div>
        }
      />

      <PageBody className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="grid min-w-0 gap-14">
          <ProblemSection id="posted" title={copy.posted} problems={posted} empty={copy.noPosted} />
          <ProblemSection id="faces" title={copy.faces} problems={faced} empty={copy.noFaces} />
        </div>
        <div className="grid gap-8 lg:sticky lg:top-24">
        <TreasuryPanel treasury={treasury} />
        <ProfileCareerPanels
          details={{
            profession: person.profession,
            organization: person.organization,
            city: person.city,
            country: person.country,
            languages: Array.isArray(person.languages) ? person.languages : [],
            yearsOfExperience: person.yearsOfExperience,
            pastWorkExperience: Array.isArray(person.pastWorkExperience) ? person.pastWorkExperience : [],
            workedOnProjects: Array.isArray(person.workedOnProjects) ? person.workedOnProjects : [],
            education: Array.isArray(person.education) ? person.education : [],
            githubUrl: person.githubUrl,
            linkedinUrl: person.linkedinUrl,
            portfolioUrl: person.portfolioUrl,
          }}
        />
        <Panel as="aside" className="grid gap-7">
          <section aria-labelledby="person-picks" className="grid gap-3">
            <h2 id="person-picks" className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
              {pages.profile.picksTitle}
            </h2>
            {picks.skills.length + picks.interests.length === 0 && !person.otherInterests && (
              <p className="text-sm text-muted-foreground">{pages.profile.none}</p>
            )}
            <ul className="flex flex-wrap gap-2">
              {[...picks.skills.map((s) => ({ ...s, tone: "bg-brand text-brand-foreground" })), ...picks.interests.map((i) => ({ ...i, tone: "bg-accent text-accent-foreground" }))].map((p) => (
                <li key={p.id} className={cn("rounded-full px-3 py-1 text-sm font-medium", p.tone)}>
                  {p.name}
                </li>
              ))}
            </ul>
            {person.otherInterests && (
              <p className="rounded-xl bg-muted/60 px-3 py-2 text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">Other domains:</span> {person.otherInterests}
              </p>
            )}
          </section>
          <section aria-labelledby="person-clans">
            <h2 id="person-clans" className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
              {copy.clans} · {clans.length}
            </h2>
            {clans.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">{copy.noClans}</p>
            ) : (
              <ul className="mt-3 grid gap-2">
                {clans.map((c) => (
                  <li key={c.id}>
                    <Link href={`/clans/${c.slug}`} className="font-display text-lg font-extrabold tracking-tight hover:text-brand">
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <PeopleList id="person-followers" title={copy.followersTitle} people={follow.followers} empty={copy.nobody} />
          <PeopleList id="person-following" title={copy.followingTitle} people={follow.following} empty={copy.nobody} />
          <TagChips id="person-tags" title={copy.tagsTitle} tags={follow.tags} empty={copy.nobody} />
        </Panel>
        </div>
      </PageBody>
    </>
  );
}

export async function generateMetadata({ params }: PageProps<"/people/[id]">): Promise<Metadata> {
  await connection();
  const { id } = await params;
  const person = await getPerson(await getDb(), id);
  return person ? { title: person.name, alternates: { canonical: `/people/${person.id}` } } : { title: "Person not found" };
}

export default function Page({ params }: PageProps<"/people/[id]">) {
  return (
    <Suspense fallback={<PageHeroSkeleton />}>
      <PersonPage params={params} />
    </Suspense>
  );
}
