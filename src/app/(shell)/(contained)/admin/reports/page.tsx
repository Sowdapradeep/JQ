import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon, BotIcon, FlagIcon, ShieldCheckIcon } from "lucide-react";
import { listQueue, type QueueItem } from "@/core/moderation";
import { Panel, PageBody } from "@/features/page/page-body";
import { heroChip, PageHero } from "@/features/page/page-hero";
import { formatAgo } from "@/features/problems/labels";
import { requireAdmin } from "@/server/auth";
import { getDb } from "@/server/db";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { Input } from "@/ui/input";
import { EmptyState } from "@/ui/layout";
import { resolveReportAction } from "../actions";

export const metadata: Metadata = { title: "Moderation queue", robots: { index: false } };

const WHAT: Record<QueueItem["targetType"], string> = {
  problem: "Problem",
  solution: "Solution",
  comment: "Comment",
  message: "Room message",
  precious: "Precious Problem",
  user: "Person",
};

function Item({ item }: { item: QueueItem }) {
  const t = item.target;
  const small = buttonVariants({ variant: "outline", size: "sm" });
  return (
    <li className="rounded-[24px] bg-card p-6 ring-1 ring-foreground/10">
      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-wider uppercase">
        <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1", item.source === "ai" ? "bg-glow text-white" : "bg-accent text-accent-foreground")}>
          {item.source === "ai" ? <BotIcon className="size-3.5" aria-hidden="true" /> : <FlagIcon className="size-3.5" aria-hidden="true" />}
          {item.source === "ai" ? "AI flag" : `Reported by ${item.reporter ?? "someone"}`}
        </span>
        <span className="text-muted-foreground">
          {WHAT[item.targetType]} · {formatAgo(item.createdAt)}
        </span>
      </div>
      <p className="mt-3 text-[15px]">
        <strong>Reason:</strong> {item.reason}
      </p>
      {t ? (
        <>
          <blockquote className="mt-3 line-clamp-4 rounded-2xl bg-muted/60 px-4 py-3 text-[15px] whitespace-pre-line">{t.preview}</blockquote>
          <p className="mt-2 text-sm text-muted-foreground">
            By{" "}
            <Link href={`/people/${t.authorId}`} className="font-medium text-foreground hover:text-brand">
              {t.authorName}
            </Link>
            {t.authorVerified && " · verified"}
            {t.authorSuspended && " · suspended"}
            {t.hidden && " · already hidden"} ·{" "}
            <Link href={t.href} className="underline underline-offset-4">
              Open
            </Link>
          </p>
          <div className="mt-5 flex flex-wrap items-end gap-2">
            {item.targetType !== "user" && !t.hidden && (
              <form action={resolveReportAction.bind(null, item.id, "hide")}>
                <button className={buttonVariants({ variant: "destructive", size: "sm" })}>Hide it</button>
              </form>
            )}
            <form action={resolveReportAction.bind(null, item.id, "warn")} className="flex items-end gap-2">
              <label className="sr-only" htmlFor={`warn-${item.id}`}>
                Warning to {t.authorName}
              </label>
              <Input id={`warn-${item.id}`} name="message" placeholder="Warning message" className="h-8 w-56 rounded-full text-sm" />
              <button className={small}>Warn</button>
            </form>
            {!t.authorSuspended && (
              <form action={resolveReportAction.bind(null, item.id, "suspend")}>
                <button className={small}>Suspend author</button>
              </form>
            )}
            {t.authorVerified && (
              <form action={resolveReportAction.bind(null, item.id, "unverify")}>
                <button className={small}>Remove verification</button>
              </form>
            )}
            <form action={resolveReportAction.bind(null, item.id, "dismiss")}>
              <button className={buttonVariants({ variant: "ghost", size: "sm" })}>Dismiss</button>
            </form>
          </div>
        </>
      ) : (
        <form action={resolveReportAction.bind(null, item.id, "dismiss")} className="mt-3">
          <p className="mb-2 text-sm text-muted-foreground">The reported item no longer exists.</p>
          <button className={buttonVariants({ variant: "ghost", size: "sm" })}>Dismiss</button>
        </form>
      )}
    </li>
  );
}

async function Queue() {
  const admin = await requireAdmin("/admin/reports");
  const queue = await listQueue(await getDb(), admin.id);
  if (!queue) return null;
  if (queue.length === 0) return <EmptyState icon={<ShieldCheckIcon />} title="Nothing to review." description="Reports and AI flags show up here." />;
  return (
    <ul aria-label="Moderation queue" className="grid gap-4">
      {queue.map((item) => (
        <Item key={item.id} item={item} />
      ))}
    </ul>
  );
}

export default function ReportsPage() {
  return (
    <>
      <PageHero
        tone="brand"
        size="md"
        top={
          <Link href="/admin" className={heroChip}>
            <ArrowLeftIcon className="size-3.5" aria-hidden="true" /> Admin
          </Link>
        }
        eyebrow="Moderation"
        headline={{ plain: "review the", accent: "queue.", label: "Moderation queue" }}
        description="Reports from people and flags from the AI check. Nothing is removed until you act."
      />
      <PageBody narrow>
        <Suspense fallback={<Panel className="h-80 animate-skeleton">{null}</Panel>}>
          <Queue />
        </Suspense>
      </PageBody>
    </>
  );
}
