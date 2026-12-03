import { and, asc, count, desc, eq, gte, ilike, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { CLAN_LIMITS } from "./clan-rules";
import { schema, type Db } from "./db";
import { isUuid } from "./ids";
import { notify, personName } from "./notifications";
import { cleanText } from "./text";
import { isSuspended, SUSPENDED_MESSAGE } from "./users";

const { clanMembers, clans, directMessages, messages, problems, rooms, userFollows, users } = schema;

export const DM_SHOWN = 100;

export type ChatPerson = {
  id: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
  profession: string | null;
};

export type DirectMessageView = {
  id: string;
  senderId: string;
  recipientId: string;
  body: string;
  readAt: Date | null;
  createdAt: Date;
  author: ChatPerson;
};

export type DirectThreadSummary = {
  peer: ChatPerson;
  lastMessage: {
    id: string;
    body: string;
    senderId: string;
    createdAt: Date;
  } | null;
  unreadCount: number;
  relation: "friend" | "colleague" | "both" | "direct";
  sharedClans: string[];
};

export type FriendContact = {
  person: ChatPerson;
  kind: "mutual" | "following" | "follower";
};

export type ColleagueContact = {
  person: ChatPerson;
  clans: { id: string; slug: string; name: string }[];
};

export type ClanRoomChatSummary = {
  roomId: string;
  roomName: string;
  kind: "general" | "problem";
  clanId: string;
  clanSlug: string;
  clanName: string;
  clanAvatarUrl: string | null;
  lastMessage: {
    body: string;
    authorName: string;
    createdAt: Date;
  } | null;
};

export type SuggestedClanSummary = {
  id: string;
  slug: string;
  name: string;
};

export type ChatOverview = {
  totalUnread: number;
  threads: DirectThreadSummary[];
  friends: FriendContact[];
  colleagues: ColleagueContact[];
  clanRooms: ClanRoomChatSummary[];
  suggestedPeople: ChatPerson[];
  suggestedClans: SuggestedClanSummary[];
};

const personColumns = {
  id: users.id,
  name: users.name,
  username: users.username,
  avatarUrl: users.avatarUrl,
  profession: users.profession,
};

function toPerson(r: { id: string; name: string; username: string | null; avatarUrl: string | null; profession: string | null }): ChatPerson {
  return {
    id: r.id,
    name: r.name,
    username: r.username,
    avatarUrl: r.avatarUrl,
    profession: r.profession,
  };
}

/** Fast unread direct-message counter used by the top navbar badge. */
export async function getUnreadChatCount(db: Db, userId: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(directMessages)
    .where(and(eq(directMessages.recipientId, userId), isNull(directMessages.readAt)));
  return Number(row?.n ?? 0);
}

/**
 * Loads the caller's complete messaging hub:
 * - active direct chat threads (with unread count & latest message),
 * - Friends (people followed / followers),
 * - Colleagues (fellow active members across shared Clans),
 * - Clan Rooms (with each room's latest message preview).
 */
export async function listChatOverview(db: Db, userId: string): Promise<ChatOverview> {
  const myClanRows = await db
    .select({ clanId: clanMembers.clanId })
    .from(clanMembers)
    .where(and(eq(clanMembers.userId, userId), eq(clanMembers.status, "active")));
  const myClanIds = myClanRows.map((c) => c.clanId);

  const [dmRows, followingRows, followerRows, colleagueRows, roomRows, recentUsersRows, publicClanRows] = await Promise.all([
    db
      .select({
        id: directMessages.id,
        senderId: directMessages.senderId,
        recipientId: directMessages.recipientId,
        body: directMessages.body,
        readAt: directMessages.readAt,
        createdAt: directMessages.createdAt,
      })
      .from(directMessages)
      .where(or(eq(directMessages.senderId, userId), eq(directMessages.recipientId, userId)))
      .orderBy(desc(directMessages.createdAt), desc(directMessages.id)),
    db
      .select(personColumns)
      .from(userFollows)
      .innerJoin(users, eq(users.id, userFollows.followeeId))
      .where(eq(userFollows.followerId, userId)),
    db
      .select(personColumns)
      .from(userFollows)
      .innerJoin(users, eq(users.id, userFollows.followerId))
      .where(eq(userFollows.followeeId, userId)),
    myClanIds.length > 0
      ? db
          .select({
            ...personColumns,
            clanId: clans.id,
            clanSlug: clans.slug,
            clanName: clans.name,
          })
          .from(clanMembers)
          .innerJoin(users, eq(users.id, clanMembers.userId))
          .innerJoin(clans, eq(clans.id, clanMembers.clanId))
          .where(and(inArray(clanMembers.clanId, myClanIds), eq(clanMembers.status, "active"), ne(clanMembers.userId, userId)))
      : Promise.resolve([]),
    myClanIds.length > 0
      ? db
          .select({
            roomId: rooms.id,
            roomName: sql<string>`coalesce(${problems.title}, ${rooms.name})`,
            kind: rooms.kind,
            roomCreatedAt: rooms.createdAt,
            clanId: clans.id,
            clanSlug: clans.slug,
            clanName: clans.name,
            clanAvatarUrl: clans.avatarUrl,
          })
          .from(rooms)
          .innerJoin(clans, eq(clans.id, rooms.clanId))
          .leftJoin(problems, eq(problems.id, rooms.problemId))
          .where(inArray(rooms.clanId, myClanIds))
          .orderBy(asc(clans.name), desc(eq(rooms.kind, "general")), asc(rooms.createdAt))
      : Promise.resolve([]),
    db
      .select(personColumns)
      .from(users)
      .where(and(ne(users.id, userId), isNull(users.suspendedAt)))
      .orderBy(desc(users.createdAt))
      .limit(20),
    db
      .select({ id: clans.id, slug: clans.slug, name: clans.name })
      .from(clans)
      .orderBy(desc(clans.createdAt))
      .limit(10),
  ]);

  const peopleById = new Map<string, ChatPerson>();
  const followingIds = new Set<string>();
  const followerIds = new Set<string>();

  for (const r of followingRows) {
    followingIds.add(r.id);
    peopleById.set(r.id, toPerson(r));
  }
  for (const r of followerRows) {
    followerIds.add(r.id);
    peopleById.set(r.id, toPerson(r));
  }

  const friendIds = new Set([...followingIds, ...followerIds]);
  const friends: FriendContact[] = Array.from(friendIds)
    .map((id) => ({
      person: peopleById.get(id)!,
      kind: (followingIds.has(id) && followerIds.has(id) ? "mutual" : followingIds.has(id) ? "following" : "follower") as FriendContact["kind"],
    }))
    .sort((a, b) => a.person.name.localeCompare(b.person.name));

  const colleagueMap = new Map<string, ColleagueContact>();
  for (const r of colleagueRows) {
    peopleById.set(r.id, toPerson(r));
    const entry = colleagueMap.get(r.id) ?? { person: toPerson(r), clans: [] };
    if (!entry.clans.some((c) => c.id === r.clanId)) {
      entry.clans.push({ id: r.clanId, slug: r.clanSlug, name: r.clanName });
    }
    colleagueMap.set(r.id, entry);
  }
  const colleagues = Array.from(colleagueMap.values()).sort((a, b) => a.person.name.localeCompare(b.person.name));

  // Track latest DM and unread count per peer.
  const latestByPeer = new Map<string, DirectThreadSummary["lastMessage"]>();
  const unreadByPeer = new Map<string, number>();
  const missingPeerIds = new Set<string>();

  for (const m of dmRows) {
    const peerId = m.senderId === userId ? m.recipientId : m.senderId;
    if (!latestByPeer.has(peerId)) {
      latestByPeer.set(peerId, {
        id: m.id,
        body: m.body,
        senderId: m.senderId,
        createdAt: m.createdAt,
      });
    }
    if (m.recipientId === userId && m.readAt === null) {
      unreadByPeer.set(peerId, (unreadByPeer.get(peerId) ?? 0) + 1);
    }
    if (!peopleById.has(peerId)) missingPeerIds.add(peerId);
  }

  if (missingPeerIds.size > 0) {
    const extraPeers = await db.select(personColumns).from(users).where(inArray(users.id, Array.from(missingPeerIds)));
    for (const p of extraPeers) peopleById.set(p.id, toPerson(p));
  }

  // Build unified direct thread list for anyone you've chatted with.
  const threads: DirectThreadSummary[] = [];
  let totalUnread = 0;

  for (const [peerId, lastMessage] of latestByPeer.entries()) {
    const peer = peopleById.get(peerId);
    if (!peer) continue;
    const unreadCount = unreadByPeer.get(peerId) ?? 0;
    totalUnread += unreadCount;
    const isFriend = friendIds.has(peerId);
    const sharedClans = colleagueMap.get(peerId)?.clans.map((c) => c.name) ?? [];
    const relation: DirectThreadSummary["relation"] =
      isFriend && sharedClans.length > 0 ? "both" : isFriend ? "friend" : sharedClans.length > 0 ? "colleague" : "direct";

    threads.push({
      peer,
      lastMessage,
      unreadCount,
      relation,
      sharedClans,
    });
  }

  // Latest message preview for every Clan Room the caller belongs to.
  const roomIds = roomRows.map((r) => r.roomId);
  const latestRoomMsgByRoom = new Map<string, ClanRoomChatSummary["lastMessage"]>();
  if (roomIds.length > 0) {
    const rankedRoomMsgs = db
      .select({
        roomId: messages.roomId,
        body: messages.body,
        createdAt: messages.createdAt,
        authorName: users.name,
        rn: sql<number>`row_number() over (partition by ${messages.roomId} order by ${messages.createdAt} desc, ${messages.id} desc)`.as("rn"),
      })
      .from(messages)
      .innerJoin(users, eq(users.id, messages.authorId))
      .where(and(inArray(messages.roomId, roomIds), isNull(messages.hiddenAt)))
      .as("ranked_room_msgs");

    const latestRows = await db
      .select({
        roomId: rankedRoomMsgs.roomId,
        body: rankedRoomMsgs.body,
        createdAt: rankedRoomMsgs.createdAt,
        authorName: rankedRoomMsgs.authorName,
      })
      .from(rankedRoomMsgs)
      .where(sql`${rankedRoomMsgs.rn} = 1`);

    for (const r of latestRows) {
      latestRoomMsgByRoom.set(r.roomId, {
        body: r.body,
        authorName: r.authorName,
        createdAt: r.createdAt,
      });
    }
  }

  const clanRooms: ClanRoomChatSummary[] = roomRows
    .map((r) => ({
      roomId: r.roomId,
      roomName: r.roomName,
      kind: r.kind,
      clanId: r.clanId,
      clanSlug: r.clanSlug,
      clanName: r.clanName,
      clanAvatarUrl: r.clanAvatarUrl,
      lastMessage: latestRoomMsgByRoom.get(r.roomId) ?? null,
    }))
    .sort((a, b) => {
      const aTime = a.lastMessage?.createdAt.getTime() ?? 0;
      const bTime = b.lastMessage?.createdAt.getTime() ?? 0;
      if (aTime !== bTime) return bTime - aTime;
      return a.clanName.localeCompare(b.clanName);
    });

  const myClanSet = new Set(myClanIds);
  const suggestedPeople = recentUsersRows
    .filter((u) => !peopleById.has(u.id))
    .slice(0, 12)
    .map(toPerson);
  const suggestedClans = publicClanRows.filter((c) => !myClanSet.has(c.id)).slice(0, 6);

  return {
    totalUnread,
    threads,
    friends,
    colleagues,
    clanRooms,
    suggestedPeople,
    suggestedClans,
  };
}

/** Searches Connectify members by name, @username, or profession to start a new chat. */
export async function searchPeopleForChat(db: Db, userId: string, rawQuery: string): Promise<ChatPerson[]> {
  const q = rawQuery.trim().replace(/^@+/, "");
  if (!q) return [];
  const pattern = `%${q}%`;
  const rows = await db
    .select(personColumns)
    .from(users)
    .where(
      and(
        ne(users.id, userId),
        isNull(users.suspendedAt),
        or(ilike(users.name, pattern), ilike(users.username, pattern), ilike(users.profession, pattern)),
      ),
    )
    .orderBy(asc(users.name))
    .limit(15);
  return rows.map(toPerson);
}

/** Loads a 1-on-1 direct message conversation and marks incoming messages as read. */
export async function listDirectMessages(
  db: Db,
  userId: string,
  peerId: string,
  { since, limit = DM_SHOWN, markRead = true }: { since?: Date; limit?: number; markRead?: boolean } = {},
): Promise<{ peer: ChatPerson; messages: DirectMessageView[] } | null> {
  if (!isUuid(peerId) || peerId === userId) return null;

  const [peerRow, meRow] = await Promise.all([
    db.select(personColumns).from(users).where(eq(users.id, peerId)).then((r) => r[0]),
    db.select(personColumns).from(users).where(eq(users.id, userId)).then((r) => r[0]),
  ]);
  if (!peerRow || !meRow) return null;

  const peer = toPerson(peerRow);
  const me = toPerson(meRow);

  const pairCondition = or(
    and(eq(directMessages.senderId, userId), eq(directMessages.recipientId, peerId)),
    and(eq(directMessages.senderId, peerId), eq(directMessages.recipientId, userId)),
  );

  const rows = await db
    .select({
      id: directMessages.id,
      senderId: directMessages.senderId,
      recipientId: directMessages.recipientId,
      body: directMessages.body,
      readAt: directMessages.readAt,
      createdAt: directMessages.createdAt,
    })
    .from(directMessages)
    .where(since ? and(pairCondition, gte(directMessages.createdAt, since)) : pairCondition)
    .orderBy(desc(directMessages.createdAt), desc(directMessages.id))
    .limit(limit);

  if (markRead) {
    await db
      .update(directMessages)
      .set({ readAt: sql`now()` })
      .where(and(eq(directMessages.senderId, peerId), eq(directMessages.recipientId, userId), isNull(directMessages.readAt)));
  }

  return {
    peer,
    messages: rows.reverse().map((r) => ({
      ...r,
      author: r.senderId === userId ? me : peer,
    })),
  };
}

export type SendDirectMessageResult =
  | { ok: true; message: DirectMessageView }
  | { ok: false; error: string };

/** Sends a direct 1-on-1 message to another member. */
export async function sendDirectMessage(
  db: Db,
  userId: string,
  peerId: string,
  rawBody: string,
): Promise<SendDirectMessageResult> {
  if (!isUuid(peerId) || peerId === userId) {
    return { ok: false, error: "Recipient not found." };
  }
  const cleaned = cleanText(rawBody, { max: CLAN_LIMITS.message.max, label: "Message" });
  if (!cleaned.ok) return cleaned;
  if (await isSuspended(db, userId)) return { ok: false, error: SUSPENDED_MESSAGE };

  const [peerRow, meRow] = await Promise.all([
    db.select(personColumns).from(users).where(eq(users.id, peerId)).then((r) => r[0]),
    db.select(personColumns).from(users).where(eq(users.id, userId)).then((r) => r[0]),
  ]);
  if (!peerRow || !meRow) return { ok: false, error: "Recipient not found." };

  const [row] = await db
    .insert(directMessages)
    .values({ senderId: userId, recipientId: peerId, body: cleaned.text })
    .returning();

  const senderName = await personName(db, userId);
  await notify(db, peerId, {
    type: "direct_message",
    actorId: userId,
    text: `${senderName}: ${cleaned.text}`,
    href: `/chat?dm=${userId}`,
  });

  return {
    ok: true,
    message: {
      id: row.id,
      senderId: row.senderId,
      recipientId: row.recipientId,
      body: row.body,
      readAt: row.readAt,
      createdAt: row.createdAt,
      author: toPerson(meRow),
    },
  };
}
