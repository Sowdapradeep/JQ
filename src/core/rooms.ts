import { and, asc, desc, eq, gt, gte, isNotNull, isNull, or, sql, type SQL } from "drizzle-orm";
import { ownerCheck } from "./clan-access";
import { CLAN_LIMITS } from "./clan-rules";
import { isSuspended, SUSPENDED_MESSAGE } from "./users";
import { loadProblemViews } from "./problems";
import { schema, type Db } from "./db";
import type { Person } from "./clans";
import { isUuid } from "./problems";
import { cleanText } from "./text";
import { recordActivity } from "./trending";

/**
 * Rooms are private to a Clan's members. Every read and write here joins the Room with the
 * caller's active membership in one query, so a non-member gets exactly what a missing Room
 * gives: null / not_found. That single join is the privacy rule; there is no separate check to forget.
 */

const { rooms, messages, clanMembers, clans, users, problems } = schema;

export const ROOM_OPENED = "room_opened";
/** How many recent messages a room shows when opened. */
export const MESSAGES_SHOWN = 100;

export type RoomKind = "general" | "problem";
export type RoomView = {
  id: string;
  clanId: string;
  clanSlug: string;
  kind: RoomKind;
  /** "General", or the Problem's current title (read live, so a renamed Problem renames its Room). */
  name: string;
  problemId: string | null;
  createdAt: Date;
};
export type RoomPage = RoomView & { clan: { id: string; slug: string; name: string; ownerId: string } };

export type MessageView = { id: string; roomId: string; body: string; author: Person; createdAt: Date };
export type MessageCursor = { createdAt: Date; id: string };

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

/** Called inside createClan's transaction so a Clan never exists without its General room. */
export async function createGeneralRoom(tx: Tx | Db, clanId: string, createdBy: string): Promise<void> {
  await tx.insert(rooms).values({ clanId, kind: "general", name: "General", createdBy });
}

// ---- Membership-scoped reads -----------------------------------------------------------------

const roomColumns = {
  id: rooms.id,
  clanId: rooms.clanId,
  clanSlug: clans.slug,
  clanName: clans.name,
  clanOwnerId: clans.ownerId,
  kind: rooms.kind,
  name: sql<string>`coalesce(${problems.title}, ${rooms.name})`,
  problemId: rooms.problemId,
  createdAt: rooms.createdAt,
};
type RoomRow = {
  id: string;
  clanId: string;
  clanSlug: string;
  clanName: string;
  clanOwnerId: string;
  kind: RoomKind;
  name: string;
  problemId: string | null;
  createdAt: Date;
};
const roomView = (r: RoomRow): RoomView => ({
  id: r.id,
  clanId: r.clanId,
  clanSlug: r.clanSlug,
  kind: r.kind,
  name: r.name,
  problemId: r.problemId,
  createdAt: r.createdAt,
});

/** Rooms the caller can see: the Room must belong to a Clan they are an active member of. */
function visibleRooms(db: Db, userId: string, where: SQL) {
  return db
    .select({ ...roomColumns, viewer: users })
    .from(clanMembers)
    .innerJoin(rooms, eq(rooms.clanId, clanMembers.clanId))
    .innerJoin(clans, eq(clans.id, rooms.clanId))
    .innerJoin(users, eq(users.id, clanMembers.userId))
    .leftJoin(problems, eq(problems.id, rooms.problemId))
    .where(and(eq(clanMembers.userId, userId), eq(clanMembers.status, "active"), where));
}

/** A Clan's Rooms (General first, then Problem Rooms oldest first), or null for non-members. */
export async function listRooms(db: Db, userId: string, clanId: string): Promise<RoomView[] | null> {
  if (!isUuid(clanId)) return null;
  const rows = await visibleRooms(db, userId, eq(clanMembers.clanId, clanId)).orderBy(
    desc(eq(rooms.kind, "general")),
    asc(rooms.createdAt),
  );
  if (rows.length === 0) return null; // not a member (every Clan has at least its General room)
  return rows.map(roomView);
}

export async function getRoom(db: Db, userId: string | null, roomId: string): Promise<RoomPage | null> {
  const row = await memberRoom(db, userId, roomId);
  return row ? { ...roomView(row), clan: { id: row.clanId, slug: row.clanSlug, name: row.clanName, ownerId: row.clanOwnerId } } : null;
}

/** The Room if the caller is an active member of its Clan, with the caller's user row; otherwise null. Shared by tasks and files. */
export async function memberRoom(db: Db, userId: string | null, roomId: string) {
  if (!userId || !isUuid(roomId)) return null;
  const [row] = await visibleRooms(db, userId, eq(rooms.id, roomId));
  return row ?? null;
}

// ---- Messages ------------------------------------------------------------------------------

const toMessage = (r: { message: typeof messages.$inferSelect; author: typeof users.$inferSelect }): MessageView => ({
  id: r.message.id,
  roomId: r.message.roomId,
  body: r.message.body,
  author: { id: r.author.id, name: r.author.name, avatarUrl: r.author.avatarUrl },
  createdAt: r.message.createdAt,
});

/**
 * Messages oldest first. Without a filter: the latest MESSAGES_SHOWN. With `after` (the last message
 * the caller has): only newer ones. With `since`: everything from that moment on, inclusive, which is
 * what live updates poll with (they look back a little and drop duplicates). Null for non-members.
 */
export async function listMessages(
  db: Db,
  userId: string | null,
  roomId: string,
  { after, since, limit = MESSAGES_SHOWN }: { after?: MessageCursor; since?: Date; limit?: number } = {},
): Promise<MessageView[] | null> {
  if (!(await memberRoom(db, userId, roomId))) return null;
  const inRoom = and(eq(messages.roomId, roomId), isNull(messages.hiddenAt));
  const base = db.select({ message: messages, author: users }).from(messages).innerJoin(users, eq(users.id, messages.authorId));

  const newer = after
    ? or(gt(messages.createdAt, after.createdAt), and(eq(messages.createdAt, after.createdAt), gt(messages.id, after.id)))
    : since
      ? gte(messages.createdAt, since)
      : undefined;
  if (newer) {
    const rows = await base.where(and(inRoom, newer)).orderBy(asc(messages.createdAt), asc(messages.id)).limit(limit);
    return rows.map(toMessage);
  }
  const latest = await base.where(inRoom).orderBy(desc(messages.createdAt), desc(messages.id)).limit(limit);
  return latest.reverse().map(toMessage);
}

export type PostMessageResult = { ok: true; message: MessageView } | { ok: false; error: string };

export async function postMessage(db: Db, userId: string, roomId: string, rawBody: string): Promise<PostMessageResult> {
  const cleaned = cleanText(rawBody, { max: CLAN_LIMITS.message.max, label: "A message" });
  if (!cleaned.ok) return cleaned;
  if (await isSuspended(db, userId)) return { ok: false, error: SUSPENDED_MESSAGE };
  const body = cleaned.text;
  // The membership check also hands back the caller's user row, so the reply needs no extra lookup.
  const room = await memberRoom(db, userId, roomId);
  if (!room) return { ok: false, error: "not_found" };

  const [row] = await db.insert(messages).values({ roomId, authorId: userId, body }).returning();
  return { ok: true, message: toMessage({ message: row, author: room.viewer }) };
}

// ---- Problem Rooms --------------------------------------------------------------------------

export type OpenRoomResult =
  | { ok: true; room: RoomView }
  | { ok: false; reason: "not_found" | "not_owner" }
  | { ok: false; reason: "already_open"; roomId: string; clanSlug: string };

/** The Owner opens a Room for a Problem inside their Clan. One per (Clan, Problem). */
export async function openRoom(db: Db, callerId: string, clanId: string, problemId: string): Promise<OpenRoomResult> {
  const owner = await ownerCheck(db, callerId, clanId);
  if (!owner.ok) return owner;
  if (!isUuid(problemId)) return { ok: false, reason: "not_found" };
  const [found] = await db
    .select({ title: problems.title, clanSlug: clans.slug })
    .from(problems)
    .innerJoin(clans, eq(clans.id, clanId))
    .where(eq(problems.id, problemId));
  if (!found) return { ok: false, reason: "not_found" };

  return db.transaction(async (tx) => {
    // The unique (clan, problem) index decides who wins; the loser is told which Room already exists.
    const [row] = await tx
      .insert(rooms)
      .values({ clanId, kind: "problem", problemId, name: found.title, createdBy: callerId })
      .onConflictDoNothing({ target: [rooms.clanId, rooms.problemId] })
      .returning({ id: rooms.id, createdAt: rooms.createdAt });
    if (!row) {
      const [existing] = await tx
        .select({ id: rooms.id })
        .from(rooms)
        .where(and(eq(rooms.clanId, clanId), eq(rooms.problemId, problemId)));
      return { ok: false, reason: "already_open", roomId: existing.id, clanSlug: found.clanSlug };
    }
    await recordActivity(tx, { problemId, kind: ROOM_OPENED, actorId: callerId });
    return {
      ok: true,
      room: { id: row.id, clanId, clanSlug: found.clanSlug, kind: "problem", name: found.title, problemId, createdAt: row.createdAt },
    };
  });
}

export type WorkingClan = { id: string; slug: string; name: string; avatarUrl: string | null; roomId: string };

/** Public: the Clans that have a Room for this Problem ("Clan X is working on this"). */
export async function clansWorkingOn(db: Db, problemId: string): Promise<WorkingClan[]> {
  if (!isUuid(problemId)) return [];
  return db
    .select({ id: clans.id, slug: clans.slug, name: clans.name, avatarUrl: clans.avatarUrl, roomId: rooms.id })
    .from(rooms)
    .innerJoin(clans, eq(clans.id, rooms.clanId))
    .where(eq(rooms.problemId, problemId))
    .orderBy(asc(rooms.createdAt));
}

/**
 * The Problems a Clan is working on (it has opened a Room for them), newest first. Public: the
 * Rooms stay private, but which Problems a Clan took on is shown on its page.
 */
export async function problemsClanWorksOn(db: Db, clanId: string) {
  if (!isUuid(clanId)) return [];
  const rows = await db
    .select({ problemId: rooms.problemId })
    .from(rooms)
    .where(and(eq(rooms.clanId, clanId), isNotNull(rooms.problemId)))
    .orderBy(desc(rooms.createdAt));
  return loadProblemViews(
    db,
    rows.map((r) => r.problemId!),
  );
}
