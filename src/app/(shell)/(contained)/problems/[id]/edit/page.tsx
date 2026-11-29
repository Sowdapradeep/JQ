import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { listAttachments } from "@/core/attachments";
import { FILE_ERRORS } from "@/core/file-rules";
import { getProblem } from "@/core/problems";
import { PageBody } from "@/features/page/page-body";
import { heroChip, PageHero } from "@/features/page/page-hero";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { cn } from "@/ui/cn";
import { deleteProblemAction, updateProblemAction } from "../../actions";
import { formCard, ProblemForm } from "../../problem-form";
import { AttachmentsEditor } from "./attachments-editor";
import { DeleteButton } from "./delete-button";

export const metadata: Metadata = { title: "Edit problem" };

/** Upload refusals arrive as a short code in the URL; only these fixed sentences are ever shown. */
const ATTACHMENT_ERRORS: Record<string, string> = {
  ...FILE_ERRORS,
  author: "Only the author can add attachments.",
  limit: "This Problem already has the maximum number of attachments.",
};

async function EditForm({ params, searchParams }: PageProps<"/problems/[id]/edit">) {
  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  const user = await requireUser(`/problems/${id}/edit`);
  const db = await getDb();
  const [problem, attachments] = await Promise.all([getProblem(db, id), listAttachments(db, id)]);
  if (!problem || problem.author.id !== user.id) notFound();
  const uploadError = typeof error === "string" && error in ATTACHMENT_ERRORS ? ATTACHMENT_ERRORS[error] : null;
  const copy = pages.editProblem;

  return (
    <div className="grid gap-8">
      <Link
        href={`/problems/${problem.id}`}
        className="inline-flex w-fit items-center gap-1.5 font-medium underline decoration-brand/50 underline-offset-4 hover:decoration-brand"
      >
        <ArrowLeftIcon className="size-4" aria-hidden="true" /> {copy.back}
      </Link>
      <ProblemForm
        action={updateProblemAction.bind(null, problem.id)}
        submitLabel="Save changes"
        initial={{
          title: problem.title,
          description: problem.description,
          whoExperiences: problem.whoExperiences,
          workaround: problem.workaround ?? "",
          frequency: problem.frequency,
          impact: problem.impact,
          tags: problem.tags.join(", "),
          reach: problem.location.reach,
          country: problem.location.country?.code ?? "",
          place: problem.location.place?.id ?? "",
        }}
      />
      <AttachmentsEditor problemId={problem.id} attachments={attachments} uploadError={uploadError} />
      <form
        action={deleteProblemAction.bind(null, problem.id)}
        className={cn(formCard, "flex flex-wrap items-center justify-between gap-4 ring-2 ring-destructive/30")}
      >
        <div>
          <p className="font-display text-xl font-black tracking-tight">{copy.dangerTitle}</p>
          <p className="mt-1 text-[15px] text-muted-foreground">{copy.dangerBody}</p>
        </div>
        <DeleteButton />
      </form>
    </div>
  );
}

export default function EditProblemPage(props: PageProps<"/problems/[id]/edit">) {
  const copy = pages.editProblem;
  return (
    <>
      <PageHero
        tone="night"
        size="md"
        top={
          <Link href="/" className={heroChip}>
            <ArrowLeftIcon className="size-3.5" aria-hidden="true" /> {pages.problem.breadcrumb}
          </Link>
        }
        eyebrow={copy.eyebrow}
        headline={copy.headline}
      />
      <PageBody narrow>
        <Suspense fallback={<div className="h-[720px] animate-skeleton rounded-[28px] bg-muted" aria-hidden="true" />}>
          <EditForm {...props} />
        </Suspense>
      </PageBody>
    </>
  );
}
