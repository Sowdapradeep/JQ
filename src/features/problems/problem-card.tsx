import Link from "next/link";
import { ActivityIcon, ArrowUpRightIcon, GlobeIcon, MapPinIcon, RepeatIcon, StarIcon, UsersIcon, ZapIcon } from "lucide-react";
import { locationLabel } from "@/core/places";
import type { Impact } from "@/core/problem-rules";
import type { ProblemStatus, ProblemView } from "@/core/problems";
import { Avatar } from "@/ui/avatar";
import { Badge } from "@/ui/badge";
import { cn } from "@/ui/cn";
import { FREQUENCY_LABELS, IMPACT_LABELS, STATUS_LABELS, facingText, formatAgo, formatDate } from "./labels";
import { T } from "@/i18n/t";

export function TagList({ tags, className, tone = "light" }: { tags: string[]; className?: string; tone?: "light" | "dark" }) {
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)} aria-label="Problem tags">
      {tags.map((t) => (
        <li key={t} className="relative z-10">
          <Link
            href={`/tags/${t}`}
            className={cn(
              "inline-flex min-h-7 items-center rounded-full px-3 py-1 font-mono text-[12.5px] font-medium transition-colors",
              tone === "light" ? "bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground" : "border border-current/20 bg-current/5 hover:bg-current/15",
            )}
          >
            #{t}
          </Link>
        </li>
      ))}
    </ul>
  );
}

const IMPACT_TONE: Record<Impact, string> = {
  low: "text-muted-foreground",
  medium: "text-info",
  high: "text-warning",
  critical: "text-destructive",
};

/** Author, when it was posted, how often it happens and how badly. `tone="dark"` sits on a hero. */
export function ProblemMeta({ problem, className, tone = "light" }: { problem: ProblemView; className?: string; tone?: "light" | "dark" }) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px]",
        tone === "light" ? "text-muted-foreground" : "opacity-80",
        className,
      )}
    >
      <Link
        href={`/people/${problem.author.id}`}
        className={cn("relative z-10 inline-flex items-center gap-2 font-medium hover:underline", tone === "light" && "text-foreground")}
      >
        <Avatar src={problem.author.avatarUrl} name={problem.author.name} size="xs" />
        <span>{problem.author.name}</span>
        {problem.author.username && <span className="font-mono text-xs opacity-70">@{problem.author.username}</span>}
      </Link>
      <time dateTime={problem.createdAt.toISOString()} title={formatDate(problem.createdAt)}>
        {formatAgo(problem.createdAt)}
      </time>
      <span className="inline-flex items-center gap-1">
        {problem.location.reach === "everywhere" ? (
          <GlobeIcon className="size-3.5" aria-hidden="true" />
        ) : (
          <MapPinIcon className="size-3.5" aria-hidden="true" />
        )}
        <T>{locationLabel(problem.location)}</T>
      </span>
      <span className="inline-flex items-center gap-1">
        <RepeatIcon className="size-3.5" aria-hidden="true" />
        <T>{FREQUENCY_LABELS[problem.frequency]}</T>
      </span>
      <span className={cn("inline-flex items-center gap-1 font-medium", tone === "light" && IMPACT_TONE[problem.impact])}>
        <ZapIcon className="size-3.5" aria-hidden="true" />
        <T>{`${IMPACT_LABELS[problem.impact]} impact`}</T>
      </span>
    </div>
  );
}

export function ValidatedBadge({ className }: { className?: string }) {
  return (
    <Badge variant="success" className={cn("gap-1", className)}>
      <T>✓ Validated</T>
    </Badge>
  );
}

export function StatusBadge({ status, className }: { status: ProblemStatus; className?: string }) {
  if (status === "open") {
    return (
      <Badge variant="outline" className={className}>
        <T>{STATUS_LABELS.open}</T>
      </Badge>
    );
  }
  return (
    <Badge variant={status === "solved" ? "success" : "info"} className={className}>
      {status === "solved" ? <StarIcon aria-hidden="true" /> : <ActivityIcon aria-hidden="true" />}
      <T>{STATUS_LABELS[status]}</T>
    </Badge>
  );
}

/** How many people face it: the number that matters most, so it gets a pill of its own. */
export function FacingPill({ count, className }: { count: number; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-foreground/10 bg-card px-3 py-1.5 text-[13px] font-semibold tabular-nums",
        count > 0 && "border-transparent bg-brand text-brand-foreground",
        className,
      )}
    >
      <UsersIcon className="size-3.5" aria-hidden="true" />
      <T>{facingText(count)}</T>
    </span>
  );
}

/**
 * One problem in a feed. The title link stretches over the whole card. Hovering lifts it, wipes a
 * vermilion line along the bottom and turns the arrow. `rank` adds a big outlined number (Trending).
 */
export function ProblemCard({ problem, rank }: { problem: ProblemView; rank?: number }) {
  const href = `/problems/${problem.id}`;
  return (
    <article className="group relative flex gap-4 overflow-hidden rounded-[20px] border border-foreground/10 bg-card p-4 shadow-[0_1px_0_rgba(0,0,0,0.04),0_14px_34px_-26px_rgba(0,0,0,0.4)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:shadow-[0_28px_60px_-30px_rgba(0,0,0,0.45)] sm:gap-5 sm:rounded-[24px] sm:p-7">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-brand transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover:scale-x-100"
      />
      {rank !== undefined && (
        <span aria-hidden="true" className="display text-outline hidden w-[4.5rem] shrink-0 text-[4.5rem] text-foreground/60 transition-colors group-hover:text-brand sm:block">
          {String(rank).padStart(2, "0")}
        </span>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2.5 sm:gap-3">
          <ProblemMeta problem={problem} />
          <StatusBadge status={problem.status} />
        </div>

        <h2 className="mt-3 font-display text-[clamp(1.15rem,4.4vw,1.75rem)] leading-[1.12] font-extrabold tracking-tight text-balance sm:mt-4 sm:leading-[1.08]">
          <Link
            href={href}
            className="outline-none after:absolute after:inset-0 after:rounded-[20px] focus-visible:after:ring-2 focus-visible:after:ring-ring sm:after:rounded-[24px]"
          >
            {problem.title}
          </Link>
        </h2>

        <p className="mt-2 line-clamp-2 text-[14px] leading-relaxed break-words text-muted-foreground sm:text-[15px]">{problem.description}</p>

        <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-5">
          <FacingPill count={problem.facingCount} />
          {problem.validated && <ValidatedBadge />}
          <TagList tags={problem.tags} className="sm:ml-auto" />
          <span
            aria-hidden="true"
            className="ml-auto flex size-9 items-center justify-center rounded-full bg-signal text-signal-foreground transition-transform duration-500 group-hover:rotate-45 sm:ml-2 sm:size-10"
          >
            <ArrowUpRightIcon className="size-4" />
          </span>
        </div>
      </div>
    </article>
  );
}

export function ProblemCardSkeleton() {
  return (
    <div className="rounded-[24px] border border-foreground/10 bg-card p-7" aria-hidden="true">
      <div className="flex items-center gap-2">
        <div className="size-6 animate-skeleton rounded-full bg-muted" />
        <div className="h-3.5 w-40 animate-skeleton rounded-full bg-muted" />
      </div>
      <div className="mt-5 h-7 w-3/4 animate-skeleton rounded-xl bg-muted" />
      <div className="mt-3 h-4 w-full animate-skeleton rounded-full bg-muted" />
      <div className="mt-2 h-4 w-2/3 animate-skeleton rounded-full bg-muted" />
      <div className="mt-6 flex gap-2">
        <div className="h-8 w-36 animate-skeleton rounded-full bg-muted" />
        <div className="ml-auto size-10 animate-skeleton rounded-full bg-muted" />
      </div>
    </div>
  );
}
