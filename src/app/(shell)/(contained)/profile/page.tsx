import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { pages } from "@/config/pages";
import { clansOf } from "@/core/clans";
import { getFollowInfo, problemsByAuthor, problemsFacedBy } from "@/core/follows";
import { getProfilePicks } from "@/core/profiles";
import { getTreasury } from "@/core/treasury";
import { Panel, PageBody } from "@/features/page/page-body";
import { PageHero, PageHeroSkeleton } from "@/features/page/page-hero";
import { PeopleList, ProblemSection, TagChips } from "@/features/people/person-sections";
import { TreasuryPanel } from "@/features/people/treasury-panel";
import { VerifiedLabel } from "@/features/people/verified";
import { PrivateContactPanel, ProfileCareerPanels } from "@/features/profile/profile-details-panels";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { Button, buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { T } from "@/i18n/t";
import { Avatar } from "../clans/avatar";

export const metadata: Metadata = { title: "Your profile" };

async function ProfileBody() {
  const user = await requireUser("/profile");
  const db = await getDb();
  const [picks, clans, posted, faced, follow, treasury] = await Promise.all([
    getProfilePicks(db, user.id),
    clansOf(db, user.id),
    problemsByAuthor(db, user.id),
    problemsFacedBy(db, user.id),
    getFollowInfo(db, user.id),
    getTreasury(db, { userId: user.id }),
  ]);

  const copy = pages.profile;
  const personCopy = pages.person;

  return (
    <>
      <PageHero
        tone="night"
        eyebrow={user.verifiedAt ? <VerifiedLabel /> : copy.eyebrow}
        title={user.name}
        description={
          <div className="grid gap-1.5">
            {user.username && <p className="font-mono text-base font-medium text-[#ff6a3d]">@{user.username}</p>}
            {user.profession && (
              <p className="text-sm text-[#f4efe9]/85">
                {user.profession}
                {user.organization ? ` · ${user.organization}` : ""}
              </p>
            )}
            <p className="font-mono text-sm tracking-wide uppercase opacity-80">
              {personCopy.followers(follow.followers.length)} · {personCopy.followingCount(follow.following.length)}
            </p>
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/profile/edit" className={buttonVariants({ variant: "signal", size: "lg" })}>
              <T>Update profile</T>
            </Link>
            <form action="/auth/sign-out" method="post">
              <Button type="submit" variant="outline" size="lg" className="border-white/20 bg-white/5 text-white hover:bg-white/15">
                <T>{copy.signOut}</T>
              </Button>
            </form>
          </div>
        }
        aside={
          <div className="flex lg:justify-end">
            <Avatar name={user.name} url={user.avatarUrl} size="xl" className="-rotate-6 shadow-[0_20px_60px_-20px_rgba(124,92,255,0.8)]" />
          </div>
        }
      />

      <PageBody className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="grid min-w-0 gap-14">
          <ProblemSection id="profile-posted" title={personCopy.posted} problems={posted} empty={personCopy.noPosted} />
          <ProblemSection id="profile-faces" title={personCopy.faces} problems={faced} empty={personCopy.noFaces} />
        </div>

        <div className="grid gap-8 lg:sticky lg:top-24">
          <TreasuryPanel treasury={treasury} />

          <PrivateContactPanel
            username={user.username}
            email={user.email}
            phoneNumber={user.phoneNumber}
            phoneNumberAlt={user.phoneNumberAlt}
            address={user.address}
            city={user.city}
            country={user.country}
            dateOfBirth={user.dateOfBirth}
          />

          <ProfileCareerPanels
            details={{
              profession: user.profession,
              organization: user.organization,
              city: user.city,
              country: user.country,
              languages: Array.isArray(user.languages) ? user.languages : [],
              yearsOfExperience: user.yearsOfExperience,
              pastWorkExperience: Array.isArray(user.pastWorkExperience) ? user.pastWorkExperience : [],
              workedOnProjects: Array.isArray(user.workedOnProjects) ? user.workedOnProjects : [],
              education: Array.isArray(user.education) ? user.education : [],
              githubUrl: user.githubUrl,
              linkedinUrl: user.linkedinUrl,
              portfolioUrl: user.portfolioUrl,
            }}
          />

          <Panel as="aside" className="grid gap-7">
            <section aria-labelledby="profile-picks" className="grid gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 id="profile-picks" className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                  {copy.picksTitle}
                </h2>
                <Link href="/profile/edit" className="text-xs font-medium text-brand hover:underline">
                  {copy.edit}
                </Link>
              </div>
              {picks.skills.length + picks.interests.length === 0 && !user.otherInterests && (
                <p className="text-sm text-muted-foreground">{copy.none}</p>
              )}
              {picks.skills.length > 0 && (
                <ul aria-label="Skills" className="flex flex-wrap gap-2">
                  {picks.skills.map((s) => (
                    <li key={s.id} className="rounded-full bg-brand px-3 py-1 text-sm font-medium text-brand-foreground">
                      {s.name}
                    </li>
                  ))}
                </ul>
              )}
              {picks.interests.length > 0 && (
                <ul aria-label="Interests" className="flex flex-wrap gap-2">
                  {picks.interests.map((i) => (
                    <li key={i.id} className="rounded-full bg-accent px-3 py-1 text-sm font-medium text-accent-foreground">
                      {i.name}
                    </li>
                  ))}
                </ul>
              )}
              {user.otherInterests && (
                <p className="rounded-xl bg-muted/60 px-3 py-2 text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">Other domains:</span> {user.otherInterests}
                </p>
              )}
            </section>

            <section aria-labelledby="profile-clans">
              <h2 id="profile-clans" className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                {copy.clansTitle} · {clans.length}
              </h2>
              {clans.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  {copy.noClans}{" "}
                  <Link href="/clans" className="font-medium text-brand hover:underline">
                    {copy.findClan}
                  </Link>
                </p>
              ) : (
                <ul className="mt-3 grid gap-2">
                  {clans.map((c) => (
                    <li key={c.id}>
                      <Link href={`/clans/${c.slug}`} className={cn("font-display text-lg font-extrabold tracking-tight hover:text-brand")}>
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <PeopleList id="profile-followers" title={personCopy.followersTitle} people={follow.followers} empty={personCopy.nobody} />
            <PeopleList id="profile-following" title={personCopy.followingTitle} people={follow.following} empty={personCopy.nobody} />
            <TagChips id="profile-tags" title={personCopy.tagsTitle} tags={follow.tags} empty={personCopy.nobody} />
          </Panel>
        </div>
      </PageBody>
    </>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageHeroSkeleton />}>
      <ProfileBody />
    </Suspense>
  );
}
