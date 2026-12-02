import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeftIcon, ArrowUpRightIcon, CalendarClockIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { VerifiedLabel } from "@/features/people/verified";
import { clansOf } from "@/core/clans";
import { getPrecious, listHuntFiles, HUNT_FILE_LIMIT, type ApplicationView } from "@/core/treasure-hunt";
import { ACCEPT_FILE_TYPES, FILE_ERRORS } from "@/core/file-rules";
import { FileTextIcon } from "lucide-react";
import { Panel, PageBody, SectionHeading } from "@/features/page/page-body";
import { heroChip, PageHero, PageHeroSkeleton } from "@/features/page/page-hero";
import { formatDate } from "@/features/problems/labels";
import { getSignedInUser } from "@/server/auth";
import { signInUrl } from "@/server/auth-config";
import { getDb } from "@/server/db";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { acceptAction, reopenAction } from "../actions";
import { ApplyForm, AssignForm, SendBackForm, SubmissionStar, SubmitWorkForm } from "../hunt-forms";
import { formatReward } from "../reward";
import { ReportButton } from "@/features/moderation/report-button";

function Applicant({ a }: { a: ApplicationView }) {
  return (
    <span className="min-w-0">
      <Link href={`/people/${a.applicant.id}`} className="font-semibold hover:text-brand">
        {a.applicant.name}
      </Link>
      {a.clan && (
        <>
          {" "}
          <span className="text-muted-foreground">for</span>{" "}
          <Link href={`/clans/${a.clan.slug}`} className="font-semibold hover:text-brand">
            {a.clan.name}
          </Link>
        </>
      )}
    </span>
  );
}

async function Hunt({ params, searchParams }: PageProps<"/treasure-hunt/[id]">) {
  const user = await getSignedInUser();
  const { id } = await params;
  const db = await getDb();
  const hunt = await getPrecious(db, id, user?.id ?? null);
  if (!hunt) notFound();
  const copy = pages.hunt;
  const here = `/treasure-hunt/${hunt.id}`;
  const { isPoster, isAssignee, myApplication, deadlinePassed } = hunt.viewer;
  const myClans = user ? (await clansOf(db, user.id)).map((c) => ({ id: c.id, name: c.name })) : [];
  const files = await listHuntFiles(db, hunt.id);
  const { fileError } = await searchParams;
  const fileErrorText =
    typeof fileError === "string" ? (FILE_ERRORS[fileError as keyof typeof FILE_ERRORS] ?? (fileError === "limit" ? `At most ${HUNT_FILE_LIMIT} files.` : null)) : null;
  const canApply = Boolean(user) && !isPoster && !myApplication && hunt.status !== "completed";

  return (
    <>
      <PageHero
        tone="gold"
        backdropImage="/images/hero-treasure.jpg"
        top={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/treasure-hunt" className={heroChip}>
              <ArrowLeftIcon className="size-3.5" aria-hidden="true" /> {copy.eyebrow}
            </Link>
            <span className={cn("rounded-full px-3 py-1.5 font-mono text-[11px] tracking-wider uppercase", hunt.status === "open" ? "bg-signal text-signal-foreground" : "bg-white/10")}>
              {copy.status[hunt.status]}
            </span>
          </div>
        }
        title={hunt.title}
        description={
          <p className="font-mono text-sm tracking-wide uppercase opacity-80">
            Posted by{" "}
            <Link href={`/people/${hunt.poster.id}`} className="underline underline-offset-4">
              {hunt.poster.name}
            </Link>
            {hunt.poster.verified && (
              <span className="ml-2 normal-case">
                <VerifiedLabel />
              </span>
            )}{" "}
            · {copy.applications(hunt.applications)}
          </p>
        }
        aside={
          <div className="rounded-[24px] border border-white/10 bg-white/[0.06] p-6 backdrop-blur">
            <p className="font-mono text-[11px] tracking-[0.14em] uppercase opacity-70">Reward</p>
            <p className="mt-1 font-display text-5xl font-black tracking-tight text-[#ffd60a]">{formatReward(hunt.reward)}</p>
            <p className="mt-3 text-sm opacity-75">{copy.paymentNote}</p>
            {hunt.assignee && (
              <p className="mt-4 border-t border-white/10 pt-4 text-sm">
                Assigned to <strong>{hunt.assignee.applicant.name}</strong>
                {hunt.assignee.clan ? ` (${hunt.assignee.clan.name})` : ""}
                {hunt.deadline && hunt.status !== "completed" && (
                  <span className={cn("mt-1 flex items-center gap-1.5", deadlinePassed && "text-[#ff8a6a]")}>
                    <CalendarClockIcon className="size-4" aria-hidden="true" /> {deadlinePassed ? "Deadline passed" : "Due"} {formatDate(hunt.deadline)}
                  </span>
                )}
              </p>
            )}
          </div>
        }
      />

      <PageBody className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="grid min-w-0 gap-8">
          <Panel as="div">
            <p className="text-lg leading-relaxed break-words whitespace-pre-line">{hunt.description}</p>
            {files.length > 0 && (
              <ul aria-label="Files" className="mt-5 flex flex-wrap gap-2">
                {files.map((f) => (
                  <li key={f.id}>
                    <a href={`/treasure-hunt/${hunt.id}/files/${f.id}`} className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-sm hover:text-brand">
                      <FileTextIcon className="size-3.5" aria-hidden="true" /> {f.name}
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {isPoster && files.length < HUNT_FILE_LIMIT && hunt.status !== "completed" && (
              <form action={`/treasure-hunt/${hunt.id}/files/upload`} method="post" encType="multipart/form-data" className="mt-5 flex flex-wrap items-center gap-2 border-t border-foreground/10 pt-5">
                <label htmlFor="hunt-file" className="text-sm font-semibold">
                  Attach a brief, spec or photo
                </label>
                <input id="hunt-file" name="file" type="file" required accept={ACCEPT_FILE_TYPES} className="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-foreground file:px-4 file:py-2 file:text-sm file:text-background" />
                <button className={buttonVariants({ variant: "outline", size: "sm" })}>Upload</button>
                {fileErrorText && <p role="alert" className="w-full text-sm font-medium text-destructive">{fileErrorText}</p>}
              </form>
            )}
            {user && !isPoster && (
              <div className="mt-4 flex justify-end">
                <ReportButton targetType="precious" targetId={hunt.id} />
              </div>
            )}
            {hunt.links.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-2">
                {hunt.links.map((l) => (
                  <li key={l}>
                    <a href={l} target="_blank" rel="noopener nofollow" className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-sm hover:text-brand">
                      {new URL(l).hostname} <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {/* The assignee hands in work; the poster decides. */}
          {isAssignee && hunt.status === "assigned" && (
            <Panel>
              <SubmitWorkForm id={hunt.id} />
            </Panel>
          )}
          {isPoster && hunt.status === "submitted" && (
            <Panel className="ring-2 ring-signal">
              <SectionHeading>Work is in</SectionHeading>
              <p className="mt-2 text-[15px] text-muted-foreground">Only you decide whether the paid work is complete.</p>
              <form action={acceptAction.bind(null, hunt.id)} className="mt-5">
                <button className={buttonVariants({ variant: "brand", size: "lg" })}>Accept the work</button>
              </form>
              <div className="mt-6 border-t border-foreground/10 pt-6">
                <SendBackForm id={hunt.id} />
              </div>
            </Panel>
          )}

          {hunt.submissions.length > 0 && (
            <Panel aria-labelledby="submissions-heading">
              <SectionHeading id="submissions-heading">Submitted work</SectionHeading>
              <p className="mt-2 text-sm text-muted-foreground">Stars are a public quality signal; only the poster decides.</p>
              <ul aria-label="Submitted work" className="mt-5 grid gap-3">
                {hunt.submissions.map((s) => (
                  <li key={s.id} className={cn("rounded-[20px] p-5", s.decision === "accepted" ? "bg-success-soft" : "bg-muted/60")}>
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tracking-wider uppercase">
                      <span>{formatDate(s.createdAt)}</span>
                      <span>{s.decision === "accepted" ? "Accepted" : s.decision === "sent_back" ? "Sent back" : "Waiting for the poster"}</span>
                    </div>
                    <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-line">{s.body}</p>
                    {s.links.length > 0 && (
                      <ul className="mt-3 flex flex-wrap gap-2">
                        {s.links.map((l) => (
                          <li key={l}>
                            <a href={l} target="_blank" rel="noopener nofollow" className="inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 text-sm hover:text-brand">
                              {new URL(l).hostname} <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                    {s.note && <p className="mt-3 rounded-2xl bg-card px-4 py-3 text-sm">Poster: {s.note}</p>}
                    <div className="mt-4">
                      {user && !isPoster && !isAssignee ? (
                        <SubmissionStar id={hunt.id} submissionId={s.id} starred={s.myStar} count={s.stars} />
                      ) : (
                        <span className="font-mono text-[11px]">★ {s.stars}</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        <div className="grid gap-8 lg:sticky lg:top-24">
          <Panel as="aside" aria-labelledby="applications-heading">
            <SectionHeading id="applications-heading" className="text-xl">
              {isPoster ? "Applications" : "Your application"}
            </SectionHeading>
            {hunt.applicationsVisible.length === 0 ? (
              <p className="mt-4 text-[15px] text-muted-foreground">{isPoster ? "Nobody has applied yet." : "You haven't applied."}</p>
            ) : (
              <ul aria-label="Applications" className="mt-5 grid gap-3">
                {hunt.applicationsVisible.map((a) => (
                  <li key={a.id} className={cn("grid gap-3 rounded-2xl p-4", hunt.assignee?.id === a.id ? "bg-accent" : "bg-muted/60")}>
                    <Applicant a={a} />
                    <p className="text-sm leading-relaxed">{a.pitch}</p>
                    {isPoster && hunt.status === "open" && <AssignForm id={hunt.id} applicationId={a.id} reassign={false} name={a.applicant.name} />}
                    {isPoster && hunt.status === "assigned" && deadlinePassed && hunt.assignee?.id !== a.id && (
                      <AssignForm id={hunt.id} applicationId={a.id} reassign name={a.applicant.name} />
                    )}
                  </li>
                ))}
              </ul>
            )}
            {isPoster && hunt.status === "assigned" && deadlinePassed && (
              <form action={reopenAction.bind(null, hunt.id)} className="mt-5 border-t border-foreground/10 pt-5">
                <p className="mb-3 text-sm text-muted-foreground">The deadline passed. Reassign to someone else above, or reopen it for new applications.</p>
                <button className={buttonVariants({ variant: "outline", size: "sm" })}>Reopen for applications</button>
              </form>
            )}
          </Panel>

          {(canApply || !user) && (
            <Panel as="aside">
              {user ? (
                <ApplyForm id={hunt.id} clans={myClans} />
              ) : (
                <Link href={signInUrl(here)} className={buttonVariants({ variant: "brand", size: "lg" })}>
                  Sign in to apply
                </Link>
              )}
            </Panel>
          )}
        </div>
      </PageBody>
    </>
  );
}

export async function generateMetadata({ params }: PageProps<"/treasure-hunt/[id]">): Promise<Metadata> {
  await connection();
  const { id } = await params;
  const hunt = await getPrecious(await getDb(), id, null);
  return hunt ? { title: hunt.title, description: hunt.description.slice(0, 180) } : { title: "Not found" };
}

export default function Page(props: PageProps<"/treasure-hunt/[id]">) {
  return (
    <Suspense fallback={<PageHeroSkeleton />}>
      <Hunt {...props} />
    </Suspense>
  );
}
