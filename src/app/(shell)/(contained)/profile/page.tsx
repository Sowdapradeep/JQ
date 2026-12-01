import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRightIcon, LogOutIcon, PencilIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { clansOf } from "@/core/clans";
import { getFollowInfo, problemsByAuthor, problemsFacedBy } from "@/core/follows";
import { getProfilePicks } from "@/core/profiles";
import { Panel, PageBody, SectionHeading } from "@/features/page/page-body";
import { PageHero, PageHeroSkeleton } from "@/features/page/page-hero";
import { PeopleList, ProblemSection, TagChips } from "@/features/people/person-sections";
import { VerifiedLabel } from "@/features/people/verified";
import { TreasuryPanel } from "@/features/people/treasury-panel";
import { getTreasury } from "@/core/treasury";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { Avatar } from "../clans/avatar";

export const metadata: Metadata = { title: "Your profile" };

async function Profile() {
  const user = await requireUser("/profile");
  const db = await getDb();
  const [clans, picks, follow, posted, faced, treasury] = await Promise.all([
    clansOf(db, user.id),
    getProfilePicks(db, user.id),
    getFollowInfo(db, user.id),
    problemsByAuthor(db, user.id),
    problemsFacedBy(db, user.id),
    getTreasury(db, { userId: user.id }),
  ]);
  const copy = pages.profile;
  const person = pages.person;

  return (
    <>
      <PageHero
        tone="night"
        eyebrow={user.verifiedAt ? <VerifiedLabel /> : copy.eyebrow}
        title={user.name}
        description={
          <>
            {user.email && <p className="font-mono text-base">{user.email}</p>}
            <p className="mt-2 font-mono text-sm tracking-wide uppercase opacity-80">
              {person.followers(follow.followers.length)} · {person.followingCount(follow.following.length)}
            </p>
          </>
        }
        actions={
          <>
            {/* My problems, the ones I face, my Clans and followers live on my public page. */}
            <Link href={`/people/${user.id}`} className={buttonVariants({ variant: "signal" })}>
              My problems and public profile
            </Link>
            <form action="/auth/sign-out" method="post">
              <button className={cn(buttonVariants({ variant: "outline" }), "border-white/20 bg-white/5 text-white hover:bg-white/15")}>
                <LogOutIcon aria-hidden="true" /> {copy.signOut}
              </button>
            </form>
          </>
        }
        aside={
          <div className="flex lg:justify-end">
            <Avatar name={user.name} url={user.avatarUrl} size="xl" className="-rotate-6 shadow-[0_20px_60px_-20px_rgba(239,87,43,0.8)]" />
          </div>
        }
        sticker={{ kind: "sparkle" }}
      />

      <PageBody className="grid gap-8 md:grid-cols-2 md:items-start">
        <Panel aria-labelledby="my-picks">
          <div className="flex items-center justify-between gap-3">
            <SectionHeading id="my-picks">{copy.picksTitle}</SectionHeading>
            <Link href="/profile/edit" className={buttonVariants({ variant: "outline", size: "sm" })}>
              <PencilIcon aria-hidden="true" /> {copy.edit}
            </Link>
          </div>
          <div className="mt-6 grid gap-6">
            <PickList label="Skills" names={picks.skills.map((s) => s.name)} tone="bg-brand text-brand-foreground" />
            <PickList label="Interests" names={picks.interests.map((i) => i.name)} tone="bg-glow text-white" />
          </div>
        </Panel>

        <Panel aria-labelledby="my-clans">
          <div className="flex items-center justify-between gap-3">
            <SectionHeading id="my-clans">{copy.clansTitle}</SectionHeading>
            <span className="flex size-9 items-center justify-center rounded-full bg-muted font-display font-black tabular-nums">{clans.length}</span>
          </div>
          {clans.length === 0 ? (
            <p className="mt-5 text-[15px] text-muted-foreground">
              {copy.noClans}{" "}
              <Link href="/clans" className="font-medium text-foreground underline decoration-brand/50 underline-offset-4 hover:decoration-brand">
                {copy.findClan}
              </Link>
            </p>
          ) : (
            <ul className="mt-5 grid gap-2">
              {clans.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/clans/${c.slug}`}
                    className="group flex items-center justify-between gap-3 rounded-2xl bg-muted/60 px-4 py-3.5 transition-colors hover:bg-muted"
                  >
                    <span className="font-display text-lg font-extrabold tracking-tight">{c.name}</span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                      {c.role === "owner" ? "Owner" : "Member"}
                      <ArrowUpRightIcon className="size-4 transition-transform group-hover:rotate-45" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </PageBody>

      <PageBody className="grid gap-10 pt-0 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:pt-0">
        <div className="grid min-w-0 gap-14">
          <ProblemSection id="my-posted" title={person.posted} problems={posted} empty={person.noPosted} />
          <ProblemSection id="my-faces" title={person.faces} problems={faced} empty={person.noFaces} />
        </div>
        <div className="grid gap-8 lg:sticky lg:top-24">
        <TreasuryPanel treasury={treasury} />
        <Panel as="aside" className="grid gap-7">
          <PeopleList id="my-followers" title={person.followersTitle} people={follow.followers} empty={person.nobody} />
          <PeopleList id="my-following" title={person.followingTitle} people={follow.following} empty={person.nobody} />
          <TagChips id="my-tags" title={person.tagsTitle} tags={follow.tags} empty={person.nobody} />
        </Panel>
        </div>
      </PageBody>
    </>
  );
}

function PickList({ label, names, tone }: { label: string; names: string[]; tone: string }) {
  return (
    <div className="grid gap-2.5">
      <span className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">{label}</span>
      {names.length === 0 ? (
        <span className="text-[15px] text-muted-foreground">{pages.profile.none}</span>
      ) : (
        <ul aria-label={label} className="flex flex-wrap gap-2">
          {names.map((n, i) => (
            <li key={n} className={cn("rounded-full px-3.5 py-1.5 text-sm font-medium", tone, i % 3 === 1 && "rotate-1", i % 3 === 2 && "-rotate-1")}>
              {n}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageHeroSkeleton />}>
      <Profile />
    </Suspense>
  );
}
