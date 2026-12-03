"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRightIcon,
  BadgeCheckIcon,
  CheckIcon,
  ChevronRightIcon,
  FileTextIcon,
  FlameIcon,
  GlobeIcon,
  LightbulbIcon,
  LinkIcon,
  MapPinIcon,
  MessageCircleIcon,
  PlusIcon,
  RepeatIcon,
  Share2Icon,
  UsersIcon,
  ZapIcon,
} from "lucide-react";
import { feedAddCommentAction, feedToggleFaceAction } from "@/app/(shell)/(contained)/feed/actions";
import type { FeedCommentPreview, FeedPostView } from "@/core/feed";
import { locationLabel } from "@/core/places";
import type { Impact } from "@/core/problem-rules";
import { COMMENT_LIMITS } from "@/core/problem-rules";
import { FREQUENCY_LABELS, IMPACT_LABELS, facingText, formatAgo, formatDate } from "@/features/problems/labels";
import { StatusBadge, ValidatedBadge } from "@/features/problems/problem-card";
import { useT } from "@/i18n/t";
import { Avatar } from "@/ui/avatar";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";

type Viewer = {
  id: string;
  name: string;
  avatarUrl: string | null;
} | null;

const IMPACT_DOT: Record<Impact, string> = {
  low: "bg-muted-foreground",
  medium: "bg-info",
  high: "bg-warning",
  critical: "bg-destructive",
};

const REASON_LABELS: Record<string, string> = {
  following: "From someone you follow",
  tag: "Followed topic",
  interest: "Matches your interests",
  skill: "Matches your skills",
};

export function FeedComposerBar({ viewer }: { viewer: Viewer }) {
  const t = useT();
  return (
    <div className="pointer-events-none fixed inset-x-2.5 bottom-2.5 z-40 flex justify-center sm:inset-x-5 sm:bottom-6">
      <div className="pointer-events-auto flex w-full max-w-[42rem] items-center gap-2 rounded-full border border-black/10 bg-background/92 p-1.5 pl-2 shadow-[0_14px_38px_-10px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:gap-3 sm:p-2 sm:pl-2.5 dark:border-white/15">
        <Avatar src={viewer?.avatarUrl ?? null} name={viewer?.name ?? "?"} size="sm" className="shrink-0 sm:size-10" />
        <Link
          href={viewer ? "/problems/new" : "/sign-in?next=/problems/new"}
          className="flex h-9 min-w-0 flex-1 items-center rounded-full border border-foreground/12 bg-muted/45 px-3 text-xs text-muted-foreground transition-colors hover:border-foreground/25 hover:bg-muted/75 hover:text-foreground sm:h-10 sm:px-4 sm:text-sm"
        >
          <span className="truncate">{t("Notice a real-world problem worth fixing?")}</span>
        </Link>
        <Button asChild variant="brand" size="default" className="h-9 shrink-0 px-3 text-xs sm:h-10 sm:px-5 sm:text-sm">
          <Link href={viewer ? "/problems/new" : "/sign-in?next=/problems/new"} aria-label={t("Share a problem")}>
            <PlusIcon />
            <span className="hidden sm:inline">{t("Share a problem")}</span>
          </Link>
        </Button>
      </div>
    </div>
  );
}

export function SocialFeedCard({ post, viewer, rank }: { post: FeedPostView; viewer: Viewer; rank?: number }) {
  const t = useT();
  const router = useRouter();
  const { problem, authorMeta } = post;

  const isOwnProblem = viewer?.id === problem.author.id;
  const createdAt = new Date(problem.createdAt);

  const [faced, setFaced] = useState(post.viewerFaced);
  const [facingCount, setFacingCount] = useState(problem.facingCount);
  const [faceError, setFaceError] = useState<string | null>(null);
  const [facePending, startFaceTransition] = useTransition();

  const [comments, setComments] = useState<FeedCommentPreview[]>(post.recentComments);
  const [commentCount, setCommentCount] = useState(post.commentCount);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [commentError, setCommentError] = useState<string | null>(null);
  const [commentPending, startCommentTransition] = useTransition();
  const commentInputRef = useRef<HTMLInputElement>(null);

  const [expandedBody, setExpandedBody] = useState(false);
  const [copied, setCopied] = useState(false);

  const longBody = problem.description.length > 260;

  const subtitleBits = [
    authorMeta.profession,
    [authorMeta.city, authorMeta.country].filter(Boolean).join(", "),
  ].filter(Boolean);

  const commentsText = commentCount === 1 ? t("1 comment") : t("{n} comments").replace("{n}", String(commentCount));
  const solutionsText = post.solutionCount === 1 ? t("1 solution") : t("{n} solutions").replace("{n}", String(post.solutionCount));

  const onToggleFace = () => {
    if (!viewer) {
      router.push("/sign-in?next=/feed");
      return;
    }
    if (isOwnProblem || facePending) return;
    setFaceError(null);
    const prevFaced = faced;
    const prevCount = facingCount;
    const nextFaced = !prevFaced;
    setFaced(nextFaced);
    setFacingCount(Math.max(0, prevCount + (nextFaced ? 1 : -1)));

    startFaceTransition(async () => {
      const res = await feedToggleFaceAction(problem.id, prevFaced);
      if (!res.ok) {
        setFaced(prevFaced);
        setFacingCount(prevCount);
        setFaceError(res.error);
      } else {
        router.refresh();
      }
    });
  };

  const onOpenCommentBox = () => {
    setCommentsOpen(true);
    setTimeout(() => commentInputRef.current?.focus(), 40);
  };

  const onSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewer) {
      router.push("/sign-in?next=/feed");
      return;
    }
    const text = draft.trim();
    if (!text || commentPending) return;
    setCommentError(null);

    startCommentTransition(async () => {
      const res = await feedAddCommentAction(problem.id, text);
      if (!res.ok) {
        setCommentError(res.error);
        return;
      }
      setDraft("");
      setCommentCount((n) => n + 1);
      setComments((prev) => [
        ...prev.slice(-2),
        {
          id: res.comment.id,
          body: res.comment.body,
          createdAt: new Date(res.comment.createdAt),
          author: res.comment.author,
        },
      ]);
      router.refresh();
    });
  };

  const onShare = async () => {
    const url = new URL(`/problems/${problem.id}`, window.location.origin).toString();
    const shareText = `Do you face this too? "${problem.title}" — say so on Connectify:`;
    if (navigator.share) {
      try {
        await navigator.share({ title: problem.title, text: shareText, url });
        return;
      } catch {
        // Fallback to copy link.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt("Copy this link:", url);
    }
  };

  return (
    <article
      data-testid="feed-post-card"
      className="overflow-hidden rounded-[20px] border border-foreground/10 bg-card text-card-foreground shadow-xs transition-[border-color,box-shadow] hover:border-foreground/20 sm:rounded-[24px]"
    >
      {/* Top reason / trending strip if present */}
      {(rank !== undefined || post.reasons.length > 0) && (
        <div className="flex flex-wrap items-center gap-2 border-b border-foreground/8 bg-muted/35 px-4 py-2 font-mono text-[11px] font-medium tracking-wide text-muted-foreground uppercase sm:px-5">
          {rank !== undefined && (
            <span className="inline-flex items-center gap-1 text-brand">
              <FlameIcon className="size-3.5" aria-hidden="true" /> #{rank} Trending
            </span>
          )}
          {post.reasons.length > 0 && (
            <span>
              {REASON_LABELS[post.reasons[0]] ?? post.reasons[0]}
            </span>
          )}
        </div>
      )}

      {/* LinkedIn/Instagram style author header */}
      <header className="flex items-start justify-between gap-2.5 px-4 pt-4 pb-2.5 sm:gap-3 sm:px-5 sm:pt-5 sm:pb-3">
        <div className="flex min-w-0 items-start gap-2.5 sm:gap-3">
          <Link href={`/people/${problem.author.id}`} className="shrink-0">
            <Avatar src={problem.author.avatarUrl} name={problem.author.name} size="md" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <Link href={`/people/${problem.author.id}`} className="truncate text-sm font-semibold text-foreground hover:underline sm:text-base">
                {problem.author.name}
              </Link>
              {authorMeta.verified && (
                <BadgeCheckIcon className="size-4 shrink-0 text-info" aria-label="Verified" />
              )}
              {problem.author.username && (
                <span className="font-mono text-xs text-muted-foreground">@{problem.author.username}</span>
              )}
            </div>
            {subtitleBits.length > 0 && (
              <p className="truncate text-xs text-muted-foreground">{subtitleBits.join(" · ")}</p>
            )}
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
              <time dateTime={createdAt.toISOString()} title={formatDate(createdAt)}>
                {formatAgo(createdAt)}
              </time>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                {problem.location.reach === "everywhere" ? (
                  <GlobeIcon className="size-3" aria-hidden="true" />
                ) : (
                  <MapPinIcon className="size-3" aria-hidden="true" />
                )}
                {t(locationLabel(problem.location))}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1 sm:gap-1.5">
          {problem.validated && <ValidatedBadge />}
          <StatusBadge status={problem.status} />
        </div>
      </header>

      {/* Post body */}
      <div className="px-4 pb-3.5 sm:px-5 sm:pb-4">
        <h2 className="text-[17px] leading-snug font-bold tracking-tight text-pretty sm:text-[19px]">
          <Link href={`/problems/${problem.id}`} className="transition-colors hover:text-brand">
            {problem.title}
          </Link>
        </h2>

        <p
          className={cn(
            "mt-2 text-[14px] leading-relaxed whitespace-pre-line text-foreground/85 sm:text-[15px]",
            !expandedBody && longBody && "line-clamp-4",
          )}
        >
          {problem.description}
        </p>
        {longBody && (
          <button
            type="button"
            onClick={() => setExpandedBody((v) => !v)}
            className="mt-1 text-xs font-semibold text-muted-foreground hover:text-foreground hover:underline"
          >
            {expandedBody ? t("Show less") : t("Read more")}
          </button>
        )}

        {/* Quick problem context strip */}
        <div className="mt-3.5 grid gap-1.5 rounded-2xl bg-muted/45 px-3.5 py-2.5 text-[13px] text-muted-foreground">
          <p>
            <span className="font-semibold text-foreground">{t("Who experiences it")}:</span> {problem.whoExperiences}
          </p>
          {problem.workaround && (
            <p className="line-clamp-2">
              <span className="font-semibold text-foreground">{t("Workaround")}:</span> {problem.workaround}
            </p>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            <span className="inline-flex items-center gap-1">
              <RepeatIcon className="size-3.5" aria-hidden="true" />
              {t(FREQUENCY_LABELS[problem.frequency])}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground/85">
              <span className={cn("size-2 rounded-full", IMPACT_DOT[problem.impact])} aria-hidden="true" />
              <ZapIcon className="size-3.5" aria-hidden="true" />
              {t(`${IMPACT_LABELS[problem.impact]} impact`)}
            </span>
          </div>
        </div>

        {/* Hashtags */}
        {problem.tags.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Problem tags">
            {problem.tags.map((tag) => (
              <li key={tag}>
                <Link
                  href={`/tags/${tag}`}
                  className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 font-mono text-xs font-medium text-brand hover:bg-accent hover:text-accent-foreground"
                >
                  #{tag}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Instagram-style visual media gallery for attached images */}
      {post.images.length > 0 && (
        <div
          className={cn(
            "grid gap-1 border-y border-foreground/10 bg-muted/30",
            post.images.length === 1 ? "grid-cols-1" : "grid-cols-2",
          )}
        >
          {post.images.slice(0, 4).map((img, idx) => (
            <a
              key={img.id}
              href={img.href}
              target="_blank"
              rel="noopener"
              className={cn(
                "group relative block overflow-hidden bg-muted",
                post.images.length === 1 ? "max-h-[420px]" : "aspect-[4/3]",
                post.images.length === 3 && idx === 0 && "col-span-2 aspect-[16/9]",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- served from /problems/[id]/attachments/[attachmentId] */}
              <img
                src={img.href}
                alt={img.name}
                loading="lazy"
                className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
              />
              {idx === 3 && post.images.length > 4 && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/55 font-display text-2xl font-bold text-white">
                  +{post.images.length - 4}
                </div>
              )}
            </a>
          ))}
        </div>
      )}

      {/* Optional link/file chips */}
      {(post.links.length > 0 || post.filesCount > 0) && (
        <div className="flex flex-wrap items-center gap-2 px-5 pt-3">
          {post.links.slice(0, 2).map((link) => (
            <a
              key={link.id}
              href={link.url}
              target="_blank"
              rel="noopener nofollow"
              className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-foreground/10 bg-muted/40 px-3 py-1 text-xs font-medium hover:bg-muted"
            >
              <LinkIcon className="size-3 shrink-0 text-brand" aria-hidden="true" />
              <span className="truncate">{link.name}</span>
              <ArrowUpRightIcon className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
            </a>
          ))}
          {post.filesCount > 0 && (
            <Link
              href={`/problems/${problem.id}`}
              className="inline-flex items-center gap-1 rounded-full border border-foreground/10 bg-muted/40 px-3 py-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <FileTextIcon className="size-3" aria-hidden="true" />
              {post.filesCount} {post.filesCount === 1 ? "file" : "files"}
            </Link>
          )}
        </div>
      )}

      {/* Engagement stats bar (LinkedIn/Instagram style) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3 pb-2.5 text-xs text-muted-foreground sm:px-5">
        <span className="inline-flex items-center gap-1.5 font-medium tabular-nums">
          <span
            className={cn(
              "inline-flex size-5 items-center justify-center rounded-full",
              facingCount > 0 ? "bg-brand text-brand-foreground" : "bg-muted text-muted-foreground",
            )}
          >
            <UsersIcon className="size-3" aria-hidden="true" />
          </span>
          {t(facingText(facingCount))}
        </span>
        <div className="flex items-center gap-3 tabular-nums">
          <button
            type="button"
            onClick={() => setCommentsOpen((v) => !v)}
            className="hover:text-foreground hover:underline"
          >
            {commentsText}
          </button>
          {post.solutionCount > 0 && (
            <Link
              href={`/problems/${problem.id}#solutions-heading`}
              className="inline-flex items-center gap-1 hover:text-foreground hover:underline"
            >
              <LightbulbIcon className="size-3 text-warning" aria-hidden="true" />
              {solutionsText}
            </Link>
          )}
        </div>
      </div>

      {faceError && (
        <p role="alert" className="px-5 pb-2 text-xs font-medium text-destructive">
          {faceError}
        </p>
      )}

      {/* Action bar */}
      <div className="grid grid-cols-4 border-t border-foreground/10 px-1 py-1 sm:px-2">
        <button
          type="button"
          onClick={onToggleFace}
          disabled={isOwnProblem || facePending}
          aria-pressed={faced}
          title={isOwnProblem ? "You posted this problem" : undefined}
          className={cn(
            "flex h-[clamp(2rem,8.2vw,2.375rem)] items-center justify-center gap-1 rounded-xl px-1 text-[clamp(0.625rem,2.7vw,0.75rem)] font-semibold transition-colors sm:h-10 sm:gap-1.5 sm:px-2 sm:text-sm",
            faced ? "bg-brand/12 text-brand" : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
            isOwnProblem && "cursor-default opacity-60 hover:bg-transparent hover:text-muted-foreground",
          )}
        >
          <UsersIcon className="size-[clamp(0.75rem,3.3vw,0.875rem)] shrink-0 sm:size-4" aria-hidden="true" />
          <span className="truncate">{isOwnProblem ? t("Your problem") : faced ? t("Facing this") : t("I face this too")}</span>
        </button>

        <button
          type="button"
          onClick={onOpenCommentBox}
          aria-expanded={commentsOpen}
          className={cn(
            "flex h-[clamp(2rem,8.2vw,2.375rem)] items-center justify-center gap-1 rounded-xl px-1 text-[clamp(0.625rem,2.7vw,0.75rem)] font-semibold transition-colors sm:h-10 sm:gap-1.5 sm:px-2 sm:text-sm",
            commentsOpen ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
          )}
        >
          <MessageCircleIcon className="size-[clamp(0.75rem,3.3vw,0.875rem)] shrink-0 sm:size-4" aria-hidden="true" />
          <span className="truncate">{t("Comment")}</span>
        </button>

        <button
          type="button"
          onClick={onShare}
          className="flex h-[clamp(2rem,8.2vw,2.375rem)] items-center justify-center gap-1 rounded-xl px-1 text-[clamp(0.625rem,2.7vw,0.75rem)] font-semibold text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground sm:h-10 sm:gap-1.5 sm:px-2 sm:text-sm"
        >
          {copied ? (
            <CheckIcon className="size-[clamp(0.75rem,3.3vw,0.875rem)] shrink-0 text-success sm:size-4" aria-hidden="true" />
          ) : (
            <Share2Icon className="size-[clamp(0.75rem,3.3vw,0.875rem)] shrink-0 sm:size-4" aria-hidden="true" />
          )}
          <span className="truncate">{copied ? t("Copied!") : t("Share")}</span>
        </button>

        <Link
          href={`/problems/${problem.id}`}
          className="flex h-[clamp(2rem,8.2vw,2.375rem)] items-center justify-center gap-0.5 rounded-xl px-1 text-[clamp(0.625rem,2.7vw,0.75rem)] font-semibold text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground sm:h-10 sm:gap-1 sm:px-2 sm:text-sm"
        >
          <span className="truncate">{t("Open")}</span>
          <ChevronRightIcon className="size-[clamp(0.75rem,3.3vw,0.875rem)] shrink-0 sm:size-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Inline comment preview & composer */}
      {(commentsOpen || comments.length > 0) && (
        <div className="border-t border-foreground/8 bg-muted/25 px-5 py-3.5">
          {comments.length > 0 && (
            <ul className="grid gap-2.5">
              {(commentsOpen ? comments : comments.slice(-2)).map((c) => {
                const cDate = new Date(c.createdAt);
                return (
                  <li key={c.id} className="flex items-start gap-2.5 text-[13px]">
                    <Link href={`/people/${c.author.id}`} className="mt-0.5 shrink-0">
                      <Avatar src={c.author.avatarUrl} name={c.author.name} size="xs" />
                    </Link>
                    <div className="min-w-0 flex-1 rounded-2xl bg-card px-3.5 py-2 ring-1 ring-foreground/8">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <Link href={`/people/${c.author.id}`} className="font-semibold hover:underline">
                          {c.author.name}
                        </Link>
                        {c.author.username && (
                          <span className="font-mono text-[11px] text-muted-foreground">@{c.author.username}</span>
                        )}
                        <time dateTime={cDate.toISOString()} className="text-[11px] text-muted-foreground">
                          {formatAgo(cDate)}
                        </time>
                      </div>
                      <p className="mt-0.5 text-foreground/90 whitespace-pre-wrap break-words">{c.body}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {commentCount > comments.length && (
            <Link
              href={`/problems/${problem.id}#comments-heading`}
              className="mt-2.5 inline-block text-xs font-semibold text-muted-foreground hover:text-foreground hover:underline"
            >
              {t("View full problem")} ({commentsText}) →
            </Link>
          )}

          {commentsOpen && (
            <div className="mt-3">
              {viewer ? (
                <form onSubmit={onSubmitComment} className="flex items-center gap-2">
                  <Avatar src={viewer.avatarUrl} name={viewer.name} size="xs" className="shrink-0" />
                  <input
                    ref={commentInputRef}
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    maxLength={COMMENT_LIMITS.body.max}
                    placeholder={t("Write a comment…")}
                    aria-label={t("Write a comment…")}
                    className="h-9 min-w-0 flex-1 rounded-full border border-foreground/15 bg-card px-3.5 text-sm outline-none focus:border-brand"
                  />
                  <Button type="submit" variant="brand" size="sm" disabled={commentPending || draft.trim().length === 0}>
                    {t("Post")}
                  </Button>
                </form>
              ) : (
                <Link
                  href="/sign-in?next=/feed"
                  className="inline-flex h-9 items-center rounded-full border border-foreground/15 bg-card px-4 text-xs font-semibold hover:bg-muted"
                >
                  {t("Sign in to comment")}
                </Link>
              )}
              {commentError && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
                  {commentError}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
