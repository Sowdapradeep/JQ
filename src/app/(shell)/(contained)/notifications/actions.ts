"use server";

import { refresh } from "next/cache";
import { listNotifications, markAllRead, markRead, setNotificationPreference, unreadCount, type NotificationView } from "@/core/notifications";
import { getSignedInUser, requireUser } from "@/server/auth";
import { getDb } from "@/server/db";

/** Lightweight unread count check for background polling. */
export async function bellUnreadCountAction(): Promise<number | null> {
  const user = await getSignedInUser();
  if (!user) return null;
  return unreadCount(await getDb(), user.id);
}

/** What the bell loads when opened: the unread count and the newest few. */
export async function bellAction(): Promise<{ unread: number; recent: NotificationView[] } | null> {
  const user = await getSignedInUser();
  if (!user) return null;
  const db = await getDb();
  const [unread, recent] = await Promise.all([unreadCount(db, user.id), listNotifications(db, user.id, { limit: 8 })]);
  return { unread, recent };
}

export async function markReadAction(id: string): Promise<void> {
  const user = await getSignedInUser();
  if (user) await markRead(await getDb(), user.id, id);
}

export async function markAllReadAction(): Promise<void> {
  const user = await requireUser("/notifications");
  await markAllRead(await getDb(), user.id);
  refresh();
}

export async function setPreferenceAction(type: string, on: boolean): Promise<void> {
  const user = await requireUser("/notifications");
  await setNotificationPreference(await getDb(), user.id, type, on);
  refresh();
}
