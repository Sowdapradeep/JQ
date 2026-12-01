"use client";

import { T } from "@/i18n/t";
import { useActionState, useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRightIcon, FileTextIcon, PaperclipIcon, Trash2Icon } from "lucide-react";
import { pages } from "@/config/pages";
import { ACCEPT_FILE_TYPES, FILE_LIMITS } from "@/core/file-rules";
import { SOLUTION_LIMITS } from "@/core/solutions";
import type { SolutionView } from "@/core/solutions";
import { formatDate } from "@/features/problems/labels";
import { Avatar } from "@/ui/avatar";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { NativeSelect, Textarea } from "@/ui/input";
import { deleteSolutionAction, proposeSolutionAction, setStarAction, type SolutionFormState } from "../solutions-actions";
import { ReportButton } from "@/features/moderation/report-button";

/** Brightness levels 0–5: cool grey → yellow → amber → vermilion → violet, with a growing glow. */
const GLOW = [
  { fill: "#cfc8bf", glow: "transparent" },
  { fill: "#ffe58a", glow: "rgba(255,214,10,0.25)" },
  { fill: "#ffd60a", glow: "rgba(255,214,10,0.45)" },
  { fill: "#ffb020", glow: "rgba(255,160,32,0.55)" },
  { fill: "#ff6a3d", glow: "rgba(255,106,61,0.65)" },
  { fill: "#8b6cff", glow: "rgba(124,92,255,0.75)" },
];

/** The Solution's star: brighter and more colourful as it collects stars. */
export function StarGlow({ intensity, className }: { intensity: number; className?: string }) {
  const level = GLOW[Math.max(0, Math.min(5, intensity))];
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("size-9 transition-all duration-700", className)} style={{ filter: `drop-shadow(0 0 ${4 + intensity * 3}px ${level.glow})` }}>
      <path
        d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8L12 2.5z"
        fill={level.fill}
        stroke="#121110"
        strokeOpacity={0.15}
        strokeWidth={1}
        strokeLinejoin="round"
      />
    </svg>
  );
}

function StarButton({ solution }: { solution: SolutionView }) {
  const copy = pages.problem;
  const [starred, setStarred] = useOptimistic(solution.myStar !== null);
  const [pending, start] = useTransition();
  if (!solution.canStar) return <span className="font-mono text-[11px] text-muted-foreground"><T>{copy.cantStar}</T></span>;
  return (
    <button
      type="button"
      aria-pressed={starred}
      disabled={pending}
      title={copy.starHint}
      onClick={() =>
        start(async () => {
          setStarred(!starred);
          await setStarAction(solution.id, solution.problemId, !starred);
        })
      }
      className={cn(buttonVariants({ variant: starred ? "signal" : "outline", size: "sm" }))}
    >
      <T>{starred ? copy.starred : copy.star}</T>
    </button>
  );
}

/** One Solution: who proposed it (and for which Clan), the text, links and files, and its star. */
export function SolutionCard({
  solution,
  mine,
  signedIn,
  iFace = false,
  goal,
}: {
  solution: SolutionView;
  mine: boolean;
  signedIn: boolean;
  /** The viewer said "I face this too": they are the ones who can say whether the fix works. */
  iFace?: boolean;
  /** Stars needed for Solved (from settings), shown as progress. */
  goal?: { faced: number; normal: number };
}) {
  const copy = pages.problem;
  const base = `/problems/${solution.problemId}/solutions/${solution.id}`;
  return (
    <li id={`solution-${solution.id}`} className={cn("scroll-mt-28 rounded-[24px] p-6", solution.starred ? "bg-[#121110] text-[#f4efe9]" : "bg-muted/60")}>
      <div className="flex items-start gap-4">
        <div className="flex flex-col items-center gap-1">
          <StarGlow intensity={solution.intensity} />
          <span className="font-display text-lg font-black tabular-nums">{solution.stars.total}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <Avatar src={solution.author.avatarUrl} name={solution.author.name} size="xs" />
            <span className="font-semibold">{solution.author.name}</span>
            {solution.clan && <span className="opacity-70">{copy.forClan(solution.clan.name)}</span>}
            <span className="opacity-60">· {formatDate(solution.createdAt)}</span>
            <span
              className={cn(
                "ml-auto rounded-full px-2.5 py-0.5 font-mono text-[10px] tracking-wider uppercase",
                solution.starred ? "bg-signal text-signal-foreground" : "bg-card text-muted-foreground",
              )}
            >
              <T>{solution.starred ? copy.starredSurvivor : copy.survivor}</T>
            </span>
          </div>
          <p className="mt-3 text-[15px] leading-relaxed break-words whitespace-pre-line">{solution.body}</p>
          {iFace && !mine && solution.canStar && solution.myStar === null && (
            <p className="mt-3 rounded-2xl bg-info-soft px-4 py-2.5 text-sm font-medium text-info">
              <T>You face this problem: try this fix, then star it if it worked for you.</T>
            </p>
          )}

          {(solution.links.length > 0 || solution.files.length > 0) && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {solution.links.map((l, i) => (
                <li key={l}>
                  {i === 0 ? (
                    // The first link is usually the thing itself (an app, a site, a form): make trying it the obvious step.
                    <a href={l} target="_blank" rel="noopener nofollow" className={cn(buttonVariants({ variant: "brand", size: "sm" }), "max-w-72")}>
                      <T>Try it</T> <span className="truncate font-normal opacity-80">· {new URL(l).hostname}</span>
                      <ArrowUpRightIcon className="size-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  ) : (
                    <a href={l} target="_blank" rel="noopener nofollow" className="inline-flex max-w-72 items-center gap-1 truncate rounded-full bg-card px-3 py-1 text-sm text-foreground hover:text-brand">
                      {new URL(l).hostname} <ArrowUpRightIcon className="size-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  )}
                </li>
              ))}
              {solution.files.map((f) => (
                <li key={f.id}>
                  <a href={`${base}/files/${f.id}`} className="inline-flex max-w-72 items-center gap-1 truncate rounded-full bg-card px-3 py-1 text-sm text-foreground hover:text-brand">
                    <FileTextIcon className="size-3.5 shrink-0" aria-hidden="true" /> {f.name}
                  </a>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {signedIn && <StarButton solution={solution} />}
            {signedIn && !mine && <ReportButton targetType="solution" targetId={solution.id} onDark={solution.starred} />}
            {goal ? (
              <span className="text-[13px] opacity-80">
                {solution.starred ? (
                  "Solved: enough people starred this fix."
                ) : (
                  <>
                    <T>Solved when:</T> <span className={solution.stars.faced >= goal.faced ? "font-semibold" : undefined}>{solution.stars.faced >= goal.faced ? "✓ " : ""}{Math.min(solution.stars.faced, goal.faced)}/{goal.faced} people who face it</span>
                    {" · "}
                    <span className={solution.stars.normal >= goal.normal ? "font-semibold" : undefined}>{solution.stars.normal >= goal.normal ? "✓ " : ""}{Math.min(solution.stars.normal, goal.normal)}/{goal.normal} others</span>
                  </>
                )}
              </span>
            ) : (
              <span className="font-mono text-[11px] opacity-70">{copy.stars(solution.stars.faced, solution.stars.normal)}</span>
            )}
            {mine && (
              <span className="ml-auto flex flex-wrap items-center gap-2">
                <form action={`${base}/files/upload`} method="post" encType="multipart/form-data" className="flex items-center gap-2">
                  <label className={cn(buttonVariants({ variant: "outline", size: "sm" }), "cursor-pointer")}>
                    <PaperclipIcon aria-hidden="true" /> <T>{copy.addFile}</T>
                    <input
                      type="file"
                      name="file"
                      accept={ACCEPT_FILE_TYPES}
                      className="sr-only"
                      onChange={(e) => e.currentTarget.form?.requestSubmit()}
                    />
                  </label>
                </form>
                <form
                  action={deleteSolutionAction.bind(null, solution.id, solution.problemId)}
                  onSubmit={(e) => {
                    if (!window.confirm("Delete this solution?")) e.preventDefault();
                  }}
                >
                  <button className={buttonVariants({ variant: "ghost", size: "sm" })} aria-label={`${copy.deleteSolution} solution`}>
                    <Trash2Icon aria-hidden="true" /> <T>{copy.deleteSolution}</T>
                  </button>
                </form>
              </span>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

/** Propose a finished Solution, optionally for one of your Clans (pre-picked when coming from a Room). */
export function SolutionForm({ problemId, clans, defaultClanId }: { problemId: string; clans: { id: string; name: string }[]; defaultClanId: string | null }) {
  const copy = pages.problem;
  const [state, run, pending] = useActionState<SolutionFormState, FormData>(proposeSolutionAction.bind(null, problemId), {
    errors: {},
    values: { body: "", links: "", clanId: defaultClanId ?? "" },
    attempt: 0,
  });
  const e = state.errors;
  // Files go to the upload route once the Solution exists (plain uploads, no action body limit).
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const uploadedFor = useRef<string | null>(null);
  const router = useRouter();
  useEffect(() => {
    const id = state.createdId;
    if (!id || uploadedFor.current === id || files.length === 0) return;
    uploadedFor.current = id;
    (async () => {
      setUploading(true);
      for (const file of files) {
        const body = new FormData();
        body.set("file", file);
        await fetch(`/problems/${problemId}/solutions/${id}/files/upload`, { method: "POST", body }).catch(() => undefined);
      }
      setUploading(false);
      setFiles([]);
      router.refresh();
    })();
  }, [state.createdId, files, problemId, router]);
  return (
    <form key={state.attempt} action={run} id="propose" className="grid scroll-mt-28 gap-4 border-t border-foreground/10 pt-6" noValidate>
      <div className="grid gap-2">
        <label htmlFor="solution-body" className="font-display text-xl font-black tracking-tight">
          <T>{copy.proposeTitle}</T>
        </label>
        <p className="text-sm text-muted-foreground"><T>{copy.proposeHint}</T></p>
        <Textarea
          id="solution-body"
          name="body"
          rows={4}
          defaultValue={state.values.body}
          aria-invalid={Boolean(e.body)}
          aria-describedby={e.body ? "solution-body-error" : undefined}
        />
        {e.body && (
          <p id="solution-body-error" className="text-sm font-medium text-destructive">
            {e.body}
          </p>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_14rem]">
        <div className="grid gap-2">
          <label htmlFor="solution-links" className="text-sm font-semibold">
            <T>{copy.proposeLinks}</T>
          </label>
          <Textarea id="solution-links" name="links" rows={2} className="min-h-16" defaultValue={state.values.links} aria-invalid={Boolean(e.links)} />
          {e.links && <p className="text-sm font-medium text-destructive">{e.links}</p>}
        </div>
        {clans.length > 0 && (
          <div className="grid content-start gap-2">
            <label htmlFor="solution-clan" className="text-sm font-semibold">
              <T>{copy.proposeClan}</T>
            </label>
            <NativeSelect id="solution-clan" name="clanId" defaultValue={state.values.clanId}>
              <option value=""><T>{copy.proposeJustMe}</T></option>
              {clans.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </NativeSelect>
            {e.clanId && <p className="text-sm font-medium text-destructive">{e.clanId}</p>}
          </div>
        )}
      </div>
      <div className="grid gap-2">
        <label htmlFor="solution-files" className="text-sm font-semibold">
          Files (optional): photos, documents, up to {SOLUTION_LIMITS.files}, {FILE_LIMITS.maxBytes / 1024 / 1024} MB each
        </label>
        {/* No name: the files are uploaded after the Solution is saved, not sent with the text. */}
        <input
          id="solution-files"
          type="file"
          multiple
          accept={ACCEPT_FILE_TYPES}
          onChange={(ev) => setFiles(Array.from(ev.currentTarget.files ?? []).slice(0, SOLUTION_LIMITS.files))}
          className="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-foreground file:px-4 file:py-2 file:text-sm file:text-background"
        />
        {files.length > 0 && <p className="text-sm text-muted-foreground">{files.map((f) => f.name).join(", ")}</p>}
      </div>
      <div>
        <button disabled={pending || uploading} className={buttonVariants({ variant: "brand", size: "lg" })}>
          <T>{uploading ? "Uploading files…" : copy.proposeButton}</T>
        </button>
      </div>
    </form>
  );
}
