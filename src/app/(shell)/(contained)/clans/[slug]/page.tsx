import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeftIcon, ArrowUpRightIcon, KanbanSquareIcon, MessagesSquareIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { getClan, type Person } from "@/core/clans";
import { listRooms, problemsClanWorksOn } from "@/core/rooms";
import { ProblemSection } from "@/features/people/person-sections";
import { AddProblemToClan } from "@/features/clans/problem-picker";
import { Reveal } from "@/features/landing/reveal";
import { Panel, PageBody, SectionHeading } from "@/features/page/page-body";
import { heroChip, PageHero, PageHeroSkeleton } from "@/features/page/page-hero";
import { people } from "@/features/problems/labels";
import { getSignedInUser } from "@/server/auth";
import { signInUrl } from "@/server/auth-config";
import { getDb } from "@/server/db";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { approveJoinAction, leaveClanAction, rejectJoinAction, removeMemberAction, requestToJoinAction } from "../actions";
import { searchProblemsForClanAction } from "../rooms-actions";
import { Avatar } from "../avatar";
import { smallPrimaryButton } from "../button-styles";
import { ActionButton } from "./membership";
import { AvatarForm } from "./avatar-form";
import { TreasuryPanel } from "@/features/people/treasury-panel";
import { getTreasury } from "@/core/treasury";

/** Buttons that sit on the dark hero. */
const heroPrimary = buttonVariants({ variant: "signal", size: "lg" });
const heroSecondary = cn(buttonVariants({ variant: "outline", size: "lg" }), "border-white/20 bg-white/5 text-white hover:bg-white/15");
const heroMessage = "text-[#ffb199]";

function PersonRow({ person, children }: { person: Person; children?: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-muted/60 px-3.5 py-3">
      <Avatar name={person.name} url={person.avatarUrl} size="sm" />
      <span className="flex-1 truncate text-[15px] font-medium">{person.name}</span>
      {children}
    </li>
  );
}

/** A membership status line on the hero, with a coloured dot. */
function Status({ children, tone = "ok" }: { children: React.ReactNode; tone?: "ok" | "wait" }) {
  return (
    <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-[15px] font-medium">
      <span aria-hidden="true" className={cn("size-2 rounded-full", tone === "ok" ? "bg-[#4ade80]" : "bg-[#ffd60a]")} />
      {children}
    </p>
  );
}

async function ClanDetail({ params, searchParams }: PageProps<"/clans/[slug]">) {
  const user = await getSignedInUser(); // also marks this as per-request
  const { slug } = await params;
  const db = await getDb();
  const clan = await getClan(db, slug, user?.id ?? null);
  if (!clan) notFound();
  const copy = pages.clan;
  const here = `/clans/${clan.slug}`;
  const { avatarError } = await searchParams;
  const AVATAR_ERRORS: Record<string, string> = {
    type: "Use a PNG, JPEG, WebP or GIF image.",
    size: "The picture can be at most 2 MB.",
    not_owner: "Only the Owner can change the picture.",
  };
  const avatarMessage = typeof avatarError === "string" ? (AVATAR_ERRORS[avatarError] ?? null) : null;
  const inClan = clan.viewer === "owner" || clan.viewer === "member";
  const [rooms, treasury, workingOn, initialProblems] = await Promise.all([
    inClan && user ? listRooms(db, user.id, clan.id).then((r) => r ?? []) : Promise.resolve([]),
    getTreasury(db, { clanId: clan.id }),
    problemsClanWorksOn(db, clan.id),
    clan.viewer === "owner" ? searchProblemsForClanAction("") : Promise.resolve([]),
  ]);

  const membership = !user ? (
    <Link href={signInUrl(here)} className={heroPrimary}>
      {copy.signIn}
    </Link>
  ) : clan.viewer === "owner" ? (
    <Status>{copy.owner}</Status>
  ) : clan.viewer === "member" ? (
    <>
      <Status>{copy.member}</Status>
      <ActionButton
        action={leaveClanAction.bind(null, clan.id, clan.slug)}
        label="Leave Clan"
        className={heroSecondary}
        messageClassName={heroMessage}
        confirm={`Leave ${clan.name}? You can ask to join again later.`}
      />
    </>
  ) : clan.viewer === "pending" ? (
    <>
      <Status tone="wait">{copy.pending}</Status>
      <ActionButton
        action={leaveClanAction.bind(null, clan.id, clan.slug)}
        label="Withdraw request"
        className={heroSecondary}
        messageClassName={heroMessage}
      />
    </>
  ) : (
    <ActionButton
      action={requestToJoinAction.bind(null, clan.id, clan.slug)}
      label="Request to join"
      className={heroPrimary}
      messageClassName={heroMessage}
    />
  );

  return (
    <>
      <PageHero
        tone="clan"
        backdropImage="/images/hero-clans.jpg"
        top={
          <Link href="/clans" className={heroChip}>
            <ArrowLeftIcon className="size-3.5" aria-hidden="true" /> Clans
          </Link>
        }
        title={clan.name}
        description={
          <>
            <p className="flex flex-wrap items-center gap-2 font-mono text-sm tracking-wide uppercase opacity-80">
              <span>
                {people(clan.memberCount)} · Owner: {clan.owner.name}
              </span>
              {clan.domain && (
                <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px]">{clan.domain}</span>
              )}
            </p>
            {clan.description && <p className="mt-4 break-words whitespace-pre-line">{clan.description}</p>}
          </>
        }
        actions={
          <div role="group" aria-label="Your membership" className="flex flex-wrap items-center gap-3">
            {membership}
          </div>
        }
        aside={
          <div className="flex flex-col items-start gap-3 lg:items-end">
            <Avatar name={clan.name} url={clan.avatarUrl} size="xl" className="-rotate-6 shadow-[0_20px_60px_-20px_rgba(124,92,255,0.8)]" />
            {clan.viewer === "owner" && <AvatarForm slug={clan.slug} />}
            {avatarMessage && (
              <p role="alert" className="text-sm text-[#ffb199]">
                {avatarMessage}
              </p>
            )}
          </div>
        }
        sticker={{ kind: "sparkle" }}
      />

      <PageBody className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="grid min-w-0 gap-8">
          <div className="grid gap-4">
            {clan.viewer === "owner" && (
              <AddProblemToClan
                clanId={clan.id}
                clanSlug={clan.slug}
                existingProblemIds={workingOn.map((p) => p.id)}
                initialProblems={initialProblems}
              />
            )}
            <ProblemSection id="clan-problems" title="Problems we're working on" problems={workingOn} empty="This Clan hasn't taken on a problem yet." />
          </div>
          {inClan ? (
            <section aria-labelledby="rooms-heading">
              <SectionHeading id="rooms-heading">{copy.roomsTitle}</SectionHeading>
              <p className="mt-2 max-w-xl text-[15px] text-muted-foreground">{copy.roomsBody}</p>
              <ul aria-label="Rooms" className="mt-6 grid gap-4 sm:grid-cols-2">
                {rooms.map((r, i) => (
                  <Reveal as="li" key={r.id} delay={i * 60}>
                    <Link
                      href={`${here}/rooms/${r.id}`}
                      className={cn(
                        "group flex min-h-40 flex-col justify-between rounded-[24px] p-6 transition-all duration-500 hover:-translate-y-1",
                        r.kind === "general"
                          ? "bg-glow text-white"
                          : "bg-card shadow-[0_18px_40px_-28px_rgba(0,0,0,0.4)] ring-1 ring-foreground/10",
                      )}
                    >
                      <span className="flex items-center justify-between">
                        {r.kind === "general" ? (
                          <MessagesSquareIcon className="size-7" aria-hidden="true" />
                        ) : (
                          <KanbanSquareIcon className="size-7 text-brand" aria-hidden="true" />
                        )}
                        <ArrowUpRightIcon className="size-5 transition-transform duration-500 group-hover:rotate-45" aria-hidden="true" />
                      </span>
                      <span>
                        <span className="block font-display text-xl leading-tight font-extrabold tracking-tight">{r.name}</span>
                        <span className="mt-1 block font-mono text-[11px] tracking-wider uppercase opacity-70">
                          {r.kind === "general" ? copy.roomKinds.general : copy.roomKinds.problem}
                        </span>
                      </span>
                    </Link>
                  </Reveal>
                ))}
              </ul>
            </section>
          ) : (
            <Panel tone="accent">
              <p className="font-display text-2xl font-black tracking-tight">{copy.roomsTitle}</p>
              <p className="mt-2 max-w-xl text-[15px]">{copy.roomsBody}</p>
            </Panel>
          )}

          {clan.viewer === "owner" && clan.pending.length > 0 && (
            <Panel aria-labelledby="requests-heading" className="ring-2 ring-signal">
              <SectionHeading id="requests-heading" className="text-2xl">
                {copy.requestsTitle} ({clan.pending.length})
              </SectionHeading>
              <ul aria-label="Join requests" className="mt-5 grid gap-2">
                {clan.pending.map((p) => (
                  <PersonRow key={p.id} person={p}>
                    <ActionButton action={approveJoinAction.bind(null, clan.id, clan.slug, p.id)} label="Approve" className={smallPrimaryButton} />
                    <ActionButton action={rejectJoinAction.bind(null, clan.id, clan.slug, p.id)} label="Reject" />
                  </PersonRow>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        <div className="grid gap-8 lg:sticky lg:top-24">
        <TreasuryPanel treasury={treasury} />
        <Panel as="aside" aria-labelledby="members-heading">
          <SectionHeading id="members-heading" className="text-2xl">
            {copy.membersTitle}
          </SectionHeading>
          <ul aria-label="Members" className="mt-5 grid gap-2">
            <PersonRow person={clan.owner}>
              <span className="rounded-full bg-brand px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-white uppercase">Owner</span>
            </PersonRow>
            {clan.members.map((m) => (
              <PersonRow key={m.id} person={m}>
                {clan.viewer === "owner" && (
                  <ActionButton
                    action={removeMemberAction.bind(null, clan.id, clan.slug, m.id)}
                    label="Remove"
                    confirm={`Remove ${m.name} from ${clan.name}?`}
                  />
                )}
              </PersonRow>
            ))}
          </ul>
          {clan.members.length === 0 && <p className="mt-4 text-sm text-muted-foreground">{copy.noMembers}</p>}
        </Panel>
        </div>
      </PageBody>
    </>
  );
}

/** Title and description from the Clan itself. */
export async function generateMetadata({ params }: PageProps<"/clans/[slug]">): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const clan = await getClan(await getDb(), slug, null);
  if (!clan) return { title: "Clan not found" };
  return {
    title: clan.name,
    description: clan.description ?? pages.clans.description,
    alternates: { canonical: `/clans/${clan.slug}` },
  };
}

export default function ClanPage(props: PageProps<"/clans/[slug]">) {
  return (
    <Suspense fallback={<PageHeroSkeleton />}>
      <ClanDetail {...props} />
    </Suspense>
  );
}
