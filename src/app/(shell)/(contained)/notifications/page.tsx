import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BellOffIcon } from "lucide-react";
import { listNotifications, notificationPreferences, NOTIFICATION_TYPES, type NotificationType } from "@/core/notifications";
import { Panel, PageBody, SectionHeading } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";
import { formatAgo } from "@/features/problems/labels";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { EmptyState } from "@/ui/layout";
import { markAllReadAction } from "./actions";
import { PreferenceSwitch } from "./preference-switch";

export const metadata: Metadata = { title: "Notifications", robots: { index: false } };

async function Inbox() {
  const user = await requireUser("/notifications");
  const db = await getDb();
  const [items, prefs] = await Promise.all([listNotifications(db, user.id, { limit: 100 }), notificationPreferences(db, user.id)]);
  const unread = items.filter((n) => !n.read).length;
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <Panel aria-labelledby="inbox-heading">
        <div className="flex items-center justify-between gap-3">
          <SectionHeading id="inbox-heading">{unread ? `${unread} unread` : "All caught up"}</SectionHeading>
          {unread > 0 && (
            <form action={markAllReadAction}>
              <button className={buttonVariants({ variant: "outline", size: "sm" })}>Mark all read</button>
            </form>
          )}
        </div>
        {items.length === 0 ? (
          <EmptyState className="mt-6" icon={<BellOffIcon />} title="No notifications yet." description="Join requests, new solutions, stars and comments show up here." />
        ) : (
          <ul aria-label="Notifications" className="mt-6 grid gap-2">
            {items.map((n) => (
              <li key={n.id}>
                <Link href={`/notifications/open/${n.id}`} prefetch={false} className={cn("flex items-start gap-3 rounded-2xl px-4 py-3 transition-colors hover:bg-muted", !n.read && "bg-accent/60")}>
                  <span aria-hidden="true" className={cn("mt-2 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-brand")} />
                  <span>
                    <span className={cn("block", !n.read && "font-semibold")}>{n.text}</span>
                    <span className="text-sm text-muted-foreground">{formatAgo(n.createdAt)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Panel as="aside" aria-labelledby="prefs-heading" className="lg:sticky lg:top-24">
        <SectionHeading id="prefs-heading" className="text-xl">
          Tell me when
        </SectionHeading>
        <div className="mt-3 divide-y divide-foreground/10">
          {(Object.keys(NOTIFICATION_TYPES) as NotificationType[]).map((t) => (
            <PreferenceSwitch key={t} type={t} label={NOTIFICATION_TYPES[t].label} on={prefs[t]} />
          ))}
        </div>
      </Panel>
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <>
      <PageHero tone="night" size="md" eyebrow="Notifications" headline={{ plain: "what's", accent: "new.", label: "Notifications" }} />
      <PageBody>
        <Suspense fallback={<div className="h-96 animate-skeleton rounded-[28px] bg-muted" aria-hidden="true" />}>
          <Inbox />
        </Suspense>
      </PageBody>
    </>
  );
}
