import { and, count, desc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { schema, type Db } from "./db";
import { isUuid } from "./ids";

/**
 * In-app notifications. Each type is listed once here with a label for the preferences page;
 * features call `notify` (one person) or `notifyMany`, and nothing else needs to change for a new
 * type: the bell, the list and the preferences read this registry.
 *
 * Rules: nobody is notified about their own action; a type the person switched off is not
 * created at all.
 */
export const NOTIFICATION_TYPES = {
  problem_faced: { label: "Someone faces a problem you posted" },
  problem_validated: { label: "A problem you posted becomes Validated" },
  join_request: { label: "Someone asks to join a Clan you own" },
  join_approved: { label: "Your request to join a Clan is approved" },
  new_solution: { label: "A new solution on a problem you face" },
  solution_starred: { label: "Someone stars your solution" },
  problem_comment: { label: "A comment on a problem you posted" },
  hunt_application: { label: "Someone applies to your Precious Problem" },
  hunt_assigned: { label: "A Precious Problem is assigned to you" },
  hunt_submitted: { label: "Work is submitted on your Precious Problem" },
  hunt_accepted: { label: "Your Treasure Hunt work is accepted" },
  hunt_sent_back: { label: "Your Treasure Hunt work is sent back" },
  direct_message: { label: "A direct message from a friend or colleague" },
  account_warning: { label: "A warning from the Connectify team" },
} as const;

export type NotificationType = keyof typeof NOTIFICATION_TYPES;
export const isNotificationType = (t: string): t is NotificationType => Object.hasOwn(NOTIFICATION_TYPES, t);

export type NotificationInput = { type: NotificationType; actorId?: string | null; text: string; href: string };
export type NotificationView = { id: string; type: string; text: string; href: string; read: boolean; createdAt: Date; actor: { id: string; name: string; avatarUrl: string | null } | null };

const { notifications, notificationMutes } = schema;

/** Notifies several people at once, skipping the actor and anyone who switched this type off. */
export async function notifyMany(db: Db, userIds: string[], input: NotificationInput): Promise<number> {
  const recipients = [...new Set(userIds)].filter((id) => id !== input.actorId);
  if (recipients.length === 0) return 0;
  const muted = await db
    .select({ userId: notificationMutes.userId })
    .from(notificationMutes)
    .where(and(inArray(notificationMutes.userId, recipients), eq(notificationMutes.type, input.type)));
  const mutedSet = new Set(muted.map((m) => m.userId));
  const rows = recipients
    .filter((id) => !mutedSet.has(id))
    .map((userId) => ({ userId, type: input.type, actorId: input.actorId ?? null, text: input.text.slice(0, 300), href: input.href }));
  if (rows.length) await db.insert(notifications).values(rows);
  return rows.length;
}

export const notify = (db: Db, userId: string, input: NotificationInput) => notifyMany(db, [userId], input);

/** The newest notifications for one person. */
export async function listNotifications(db: Db, userId: string, { limit = 30 } = {}): Promise<NotificationView[]> {
  const u = schema.users;
  const rows = await db
    .select({ n: notifications, actor: { id: u.id, name: u.name, avatarUrl: u.avatarUrl } })
    .from(notifications)
    .leftJoin(u, eq(u.id, notifications.actorId))
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt), desc(notifications.id))
    .limit(limit);
  return rows.map(({ n, actor }) => ({
    id: n.id,
    type: n.type,
    text: n.text,
    href: n.href,
    read: n.readAt !== null,
    createdAt: n.createdAt,
    actor: actor?.id ? actor : null,
  }));
}

export async function unreadCount(db: Db, userId: string): Promise<number> {
  const [{ n }] = await db
    .select({ n: count() })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return Number(n);
}

/** Marks one notification read (only the recipient's own). */
export async function markRead(db: Db, userId: string, notificationId: string): Promise<void> {
  if (!isUuid(notificationId)) return;
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId), isNull(notifications.readAt)));
}

/**
 * Opening one of your notifications marks it read and gives where it points; someone else's
 * notification (or an unknown id) gives null.
 */
export async function openNotification(db: Db, userId: string, notificationId: string): Promise<string | null> {
  if (!isUuid(notificationId)) return null;
  const [row] = await db
    .update(notifications)
    .set({ readAt: sql`coalesce(${notifications.readAt}, now())` })
    .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)))
    .returning({ href: notifications.href });
  return row?.href ?? null;
}

export async function markAllRead(db: Db, userId: string): Promise<void> {
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
}

/** Which types are on for this person (all on unless switched off). */
export async function notificationPreferences(db: Db, userId: string): Promise<Record<NotificationType, boolean>> {
  const muted = new Set((await db.select({ type: notificationMutes.type }).from(notificationMutes).where(eq(notificationMutes.userId, userId))).map((m) => m.type));
  return Object.fromEntries(Object.keys(NOTIFICATION_TYPES).map((t) => [t, !muted.has(t)])) as Record<NotificationType, boolean>;
}

export async function setNotificationPreference(db: Db, userId: string, type: string, on: boolean): Promise<boolean> {
  if (!isNotificationType(type)) return false;
  if (on) await db.delete(notificationMutes).where(and(eq(notificationMutes.userId, userId), eq(notificationMutes.type, type)));
  else await db.insert(notificationMutes).values({ userId, type }).onConflictDoNothing();
  return true;
}

/** People who face a Problem (have a Contribution), except one person. */
export async function peopleWhoFace(db: Db, problemId: string, except?: string): Promise<string[]> {
  const c = schema.contributions;
  const rows = await db
    .select({ userId: c.userId })
    .from(c)
    .where(and(eq(c.problemId, problemId), except ? ne(c.userId, except) : undefined));
  return rows.map((r) => r.userId);
}

/** A person's display name, for notification text. */
export async function personName(db: Db, userId: string): Promise<string> {
  const [row] = await db.select({ name: schema.users.name }).from(schema.users).where(eq(schema.users.id, userId));
  return row?.name ?? "Someone";
}

/** A Problem's title, shortened for notification text. */
export async function problemTitle(db: Db, problemId: string): Promise<string> {
  const [row] = await db.select({ title: schema.problems.title }).from(schema.problems).where(eq(schema.problems.id, problemId));
  const t = row?.title ?? "a problem";
  return t.length > 70 ? `${t.slice(0, 67)}…` : t;
}
