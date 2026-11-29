import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeftIcon, ArrowUpRightIcon, PencilIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { listAttachments } from "@/core/attachments";
import { clansOf } from "@/core/clans";
import { listComments } from "@/core/comments";
import { getContributionSummary } from "@/core/contributions";
import { getProblem } from "@/core/problems";
import { clansWorkingOn } from "@/core/rooms";
import { getSettings } from "@/core/settings";
import { relatedProblems } from "@/core/similarity";
import { listSolutions, listSurvivors } from "@/core/solutions";
import { Panel, PageBody, SectionHeading, Eyebrow } from "@/features/page/page-body";
import { heroChip, PageHero, PageHeroSkeleton } from "@/features/page/page-hero";
import { facingText, formatDate } from "@/features/problems/labels";
import { ProblemMeta, StatusBadge, TagList, ValidatedBadge } from "@/features/problems/problem-card";
import { getSignedInUser } from "@/server/auth";
import { signInUrl, welcomeUrl } from "@/server/auth-config";
import { getDb } from "@/server/db";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { openRoomAction } from "../../clans/rooms-actions";
import { contributeAction, withdrawContributionAction } from "../actions";
import { AttachmentList } from "./attachment-list";
import { CommentForm, CommentItem } from "./comments";
import { ContributionForm } from "./contribution-form";
import { OpenRoomForm } from "./open-room-form";
import { SolutionCard, SolutionForm } from "./solutions";
import { FILE_ERRORS } from "@/core/file-rules";
import { ReportButton } from "@/features/moderation/report-button";

/** One bar of the "on the way to Validated" meter in the hero. */
function Meter({ label, value, goal, tone }: { label: string; value: number; goal: number; tone: string }) {
  const pct = Math.min(100, Math.round((value / Math.max(goal, 1)) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm opacity-80">{label}</span>
        <span className="font-display text-2xl font-black tabular-nums">
          {value}
          <span className="text-base opacity-50"> / {goal}</span>
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
        <div className={cn("h-full rounded-full transition-[width] duration-700", tone)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

async function ProblemDetail({ params, searchParams }: PageProps<"/problems/[id]">) {
  const user = await getSignedInUser(); // also marks this as per-request
  const { id } = await params;
  const db = await getDb();
  const query = await searchParams;
  // One read of the thresholds for the whole page, so the badge and the meter always agree.
  const settings = await getSettings(db);
  const [problem, contributions, working, myClans, comments, attachments, related, solutions, survivors] = await Promise.all([
    getProblem(db, id, settings),
    getContributionSummary(db, id, user?.id ?? null),
    clansWorkingOn(db, id),
    user ? clansOf(db, user.id) : Promise.resolve([]),
    listComments(db, id),
    listAttachments(db, id),
    relatedProblems(db, id),
    listSolutions(db, id, user?.id ?? null),
    listSurvivors(db, id),
  ]);
  if (!problem) notFound();
  const copy = pages.problem;
  const isAuthor = user?.id === problem.author.id;
  const here = `/problems/${problem.id}`;
  // Someone who signed in but skipped onboarding is asked to finish it before posting anything here.
  const needsOnboarding = Boolean(user && !user.onboardedAt);
  // Clans I own that have not opened a Room for this Problem yet.
  const alreadyWorking = new Set(working.map((w) => w.id));
  const canOpenWith = myClans.filter((c) => c.role === "owner" && !alreadyWorking.has(c.id));
  const myClanIds = new Set(myClans.map((c) => c.id));
  // Coming from a Room's "Propose a solution": pre-pick that Clan if the viewer is in it.
  const clanParam = typeof query.clan === "string" && myClanIds.has(query.clan) ? query.clan : null;
  const fileError = typeof query.solutionFileError === "string" ? query.solutionFileError : null;
  const fileErrorText = fileError ? (FILE_ERRORS[fileError as keyof typeof FILE_ERRORS] ?? (fileError === "limit" ? "A solution can have at most 5 files." : null)) : null;

  return (
    <article>
      <PageHero
        tone="night"
        top={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/" className={heroChip}>
              <ArrowLeftIcon className="size-3.5" aria-hidden="true" /> {copy.breadcrumb}
            </Link>
            <StatusBadge
              status={problem.status}
              className={cn("px-3 py-1.5 text-[13px]", problem.status === "open" && "border-white/25 text-[#f4efe9]")}
            />
            {problem.validated && <ValidatedBadge className="px-3 py-1.5 text-[13px]" />}
          </div>
        }
        title={problem.title}
        description={
          <div className="grid gap-4">
            <ProblemMeta problem={problem} tone="dark" className="text-[15px]" />
            <TagList tags={problem.tags} tone="dark" />
          </div>
        }
        actions={
          isAuthor ? (
            <Link
              href={`/problems/${problem.id}/edit`}
              className={cn(buttonVariants({ variant: "outline" }), "border-white/20 bg-white/5 text-white hover:bg-white/15")}
            >
              <PencilIcon /> {copy.edit}
            </Link>
          ) : undefined
        }
        aside={
          <div className="grid gap-5 rounded-[24px] border border-white/10 bg-white/[0.06] p-6 backdrop-blur">
            <p className="font-mono text-[11px] tracking-[0.14em] uppercase opacity-70">
              {problem.validated ? copy.meterDone : copy.meterTitle}
            </p>
            <Meter
              label={copy.meterPeople}
              value={problem.facingCount}
              goal={settings.validated_min_people}
              tone="bg-[#ff6a3d]"
            />
            <Meter
              label={copy.meterStories}
              value={contributions.experiences.length}
              goal={settings.validated_min_written}
              tone="bg-[#ffd60a]"
            />
          </div>
        }
      />

      <PageBody className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="grid min-w-0 gap-8">
          <Panel as="div">
            <p className="text-xl leading-relaxed break-words whitespace-pre-line sm:text-[1.35rem]">{problem.description}</p>
            {user && !isAuthor && (
              <div className="mt-4 flex justify-end">
                <ReportButton targetType="problem" targetId={problem.id} />
              </div>
            )}
          </Panel>

          <dl className="grid gap-5 sm:grid-cols-2">
            <div className="rounded-[24px] bg-accent p-6 text-accent-foreground">
              <dt className="font-mono text-[11px] tracking-[0.14em] uppercase opacity-70">{copy.who}</dt>
              <dd className="mt-3 font-display text-xl leading-snug font-extrabold tracking-tight break-words">
                {problem.whoExperiences}
              </dd>
            </div>
            <div className="rounded-[24px] bg-signal p-6 text-signal-foreground">
              <dt className="font-mono text-[11px] tracking-[0.14em] uppercase opacity-70">{copy.workaround}</dt>
              <dd className="mt-3 font-display text-xl leading-snug font-extrabold tracking-tight break-words whitespace-pre-line">
                {problem.workaround ?? copy.noWorkaround}
              </dd>
            </div>
          </dl>

          {(attachments.length > 0 || isAuthor) && (
            <Panel aria-labelledby="attachments-heading">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <SectionHeading id="attachments-heading" className="text-2xl">
                  {copy.attachments}
                </SectionHeading>
                {isAuthor && (
                  <Link
                    href={`/problems/${problem.id}/edit#attachments`}
                    className="text-sm font-medium underline decoration-brand/50 underline-offset-4 hover:decoration-brand"
                  >
                    {copy.manageAttachments}
                  </Link>
                )}
              </div>
              <div className="mt-5">
                {attachments.length > 0 ? (
                  <AttachmentList problemId={problem.id} attachments={attachments} />
                ) : (
                  <p className="text-[15px] text-muted-foreground">{copy.noAttachments}</p>
                )}
              </div>
            </Panel>
          )}

          <Panel aria-labelledby="contributions-heading">
            {/* Same author-excluding count that decides the Validated badge. */}
            <SectionHeading id="contributions-heading">{facingText(problem.facingCount)}</SectionHeading>
            <div className="mt-6">
              {!user ? (
                <Link href={signInUrl(here)} className={buttonVariants({ variant: "brand", size: "lg" })}>
                  {copy.signInToFace}
                </Link>
              ) : needsOnboarding ? (
                <FinishSetupLink here={here} />
              ) : isAuthor ? (
                <p className="rounded-2xl bg-muted px-4 py-3 text-[15px] text-muted-foreground">{copy.ownPost}</p>
              ) : (
                <ContributionForm
                  // Contributing or undoing swaps the form, which also clears any old error message.
                  key={contributions.mine ? "contributed" : "not-contributed"}
                  contribute={contributeAction.bind(null, problem.id)}
                  withdraw={withdrawContributionAction.bind(null, problem.id)}
                  mine={contributions.mine}
                />
              )}
            </div>

            {contributions.experiences.length > 0 && (
              <ul aria-label="Written experiences" className="mt-6 grid gap-3">
                {contributions.experiences.map((e) => (
                  <li key={e.id} className="relative rounded-[20px] bg-muted/60 p-5 pl-7">
                    <span aria-hidden="true" className="absolute top-5 bottom-5 left-3 w-1 rounded-full bg-brand" />
                    <p className="text-[15px] leading-relaxed break-words whitespace-pre-line">{e.experience}</p>
                    <p className="mt-2 font-mono text-[11px] text-muted-foreground">
                      {e.author.name} · {formatDate(e.updatedAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel aria-labelledby="solutions-heading">
            <SectionHeading id="solutions-heading">{copy.solutionsTitle(solutions.length)}</SectionHeading>
            {fileErrorText && (
              <p role="alert" className="mt-4 rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
                {fileErrorText}
              </p>
            )}
            {solutions.length === 0 ? (
              <p className="mt-4 text-[15px] text-muted-foreground">{copy.solutionsEmpty}</p>
            ) : (
              <ul aria-label="Solutions" className="mt-6 grid gap-3">
                {solutions.map((s) => (
                  <SolutionCard key={s.id} solution={s} mine={s.author.id === user?.id} signedIn={Boolean(user)} />
                ))}
              </ul>
            )}
            <div className="mt-6">
              {!user ? (
                <Link href={signInUrl(here)} className="font-medium underline decoration-brand/50 underline-offset-4 hover:decoration-brand">
                  {copy.signInToPropose}
                </Link>
              ) : needsOnboarding ? (
                <FinishSetupLink here={here} />
              ) : (
                <SolutionForm problemId={problem.id} clans={myClans.map((c) => ({ id: c.id, name: c.name }))} defaultClanId={clanParam} />
              )}
            </div>
          </Panel>

          <Panel aria-labelledby="comments-heading">
            <SectionHeading id="comments-heading">
              {comments.length === 1 ? "1 comment" : `${comments.length} comments`}
            </SectionHeading>
            {comments.length > 0 && (
              <ul aria-label="Comments" className="mt-6 grid gap-3">
                {comments.map((c) => (
                  <CommentItem key={`${c.id}:${c.editedAt?.getTime() ?? 0}`} comment={c} mine={c.author.id === user?.id} />
                ))}
              </ul>
            )}
            <div className="mt-6">
              {!user ? (
                <Link
                  href={signInUrl(here)}
                  className="font-medium underline decoration-brand/50 underline-offset-4 hover:decoration-brand"
                >
                  {copy.signInToComment}
                </Link>
              ) : needsOnboarding ? (
                <FinishSetupLink here={here} />
              ) : (
                <CommentForm problemId={problem.id} />
              )}
            </div>
          </Panel>
        </div>

        <div className="grid gap-8 lg:sticky lg:top-24">
          <Panel as="aside" aria-labelledby="clans-heading">
            <div className="flex items-center justify-between gap-3">
              <SectionHeading id="clans-heading" className="text-xl">
                {copy.clansTitle}
              </SectionHeading>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted font-display font-black tabular-nums">
                {working.length}
              </span>
            </div>

            {working.length === 0 ? (
              <p className="mt-4 text-[15px] text-muted-foreground">{copy.noClans}</p>
            ) : (
              <ul aria-label="Clans working on this" className="mt-5 grid gap-2">
                {working.map((w) => (
                  <li key={w.id} className="rounded-2xl bg-muted/60 p-4">
                    <Link
                      href={`/clans/${w.slug}`}
                      className="font-display text-lg font-extrabold tracking-tight hover:text-brand"
                    >
                      {w.name}
                    </Link>{" "}
                    <span className="text-sm text-muted-foreground">{copy.workingOn}</span>
                    {myClanIds.has(w.id) && (
                      <Link
                        href={`/clans/${w.slug}/rooms/${w.roomId}`}
                        className="mt-2 flex items-center gap-1 text-sm font-medium text-brand hover:underline"
                      >
                        {copy.openRoom} <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {canOpenWith.length > 0 && (
              <div className="mt-6 border-t border-foreground/10 pt-6">
                <Eyebrow className="mb-3">{copy.yourClans}</Eyebrow>
                <OpenRoomForm action={openRoomAction.bind(null, problem.id)} clans={canOpenWith} />
              </div>
            )}
          </Panel>

          <Panel as="aside" aria-labelledby="survivors-heading">
            <SectionHeading id="survivors-heading" className="text-xl">
              {copy.survivorsTitle}
            </SectionHeading>
            {survivors.length === 0 ? (
              <p className="mt-4 text-[15px] text-muted-foreground">{copy.survivorsEmpty}</p>
            ) : (
              <ul aria-label="Survivors" className="mt-5 grid gap-2">
                {survivors.map((sv) => (
                  <li key={`${sv.kind}:${sv.id}`} className="flex items-center justify-between gap-3 rounded-2xl bg-muted/60 px-4 py-3">
                    <Link href={sv.href} className="min-w-0 truncate font-display font-extrabold tracking-tight hover:text-brand">
                      {sv.name}
                    </Link>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] tracking-wider uppercase",
                        sv.starred ? "bg-signal text-signal-foreground" : "bg-card text-muted-foreground",
                      )}
                    >
                      {sv.starred ? copy.starredSurvivor : copy.survivorSolutions(sv.solutions)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel as="aside" aria-labelledby="related-heading">
            <SectionHeading id="related-heading" className="text-xl">
              {copy.relatedTitle}
            </SectionHeading>
            {related.length === 0 ? (
              <p className="mt-4 text-[15px] text-muted-foreground">{copy.relatedEmpty}</p>
            ) : (
              <ul aria-label="Related problems" className="mt-5 grid gap-2">
                {related.map(({ problem: r, score }) => (
                  <li key={r.id}>
                    <Link
                      href={`/problems/${r.id}`}
                      className="group block rounded-2xl bg-muted/60 p-4 transition-colors hover:bg-muted"
                    >
                      <span className="block font-display leading-snug font-extrabold tracking-tight group-hover:text-brand">
                        {r.title}
                      </span>
                      <span className="mt-2 flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
                        <span className="rounded-full bg-signal px-2 py-0.5 font-semibold text-signal-foreground">
                          {copy.match(score)}
                        </span>
                        {facingText(r.facingCount)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </PageBody>
    </article>
  );
}

function FinishSetupLink({ here }: { here: string }) {
  return (
    <Link href={welcomeUrl(here)} className="font-medium underline decoration-brand/50 underline-offset-4 hover:decoration-brand">
      {pages.problem.finishSetup}
    </Link>
  );
}

/** Title, description and share preview from the problem itself. */
export async function generateMetadata({ params }: PageProps<"/problems/[id]">): Promise<Metadata> {
  await connection();
  const { id } = await params;
  const problem = await getProblem(await getDb(), id);
  if (!problem) return { title: "Problem not found" };
  const description = problem.description.length > 180 ? `${problem.description.slice(0, 177).trimEnd()}…` : problem.description;
  return {
    title: problem.title,
    description,
    alternates: { canonical: `/problems/${problem.id}` },
    openGraph: {
      type: "article",
      title: problem.title,
      description,
      authors: [problem.author.name],
      tags: problem.tags,
    },
    twitter: { card: "summary_large_image", title: problem.title, description },
  };
}

export default function ProblemPage(props: PageProps<"/problems/[id]">) {
  return (
    <Suspense fallback={<PageHeroSkeleton />}>
      <ProblemDetail {...props} />
    </Suspense>
  );
}
