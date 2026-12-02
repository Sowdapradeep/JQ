import { and, asc, count, desc, eq, gt, ilike, isNull, or, sql } from "drizzle-orm";
import { ownerCheck } from "./clan-access";
import { AVATAR_LIMITS, CLAN_LIMITS } from "./clan-rules";
import { schema, type Db } from "./db";
import { notify, personName } from "./notifications";
import { pgCode } from "./pg-errors";
import { isSuspended, SUSPENDED_MESSAGE } from "./users";
import { isUuid, normaliseTag } from "./problems";
import { createGeneralRoom } from "./rooms";

const { clans, clanMembers, interests, messages, problemTags, rooms, solutions, tags, users } = schema;

export type ClanInput = { name: string; domain?: string | null; description?: string | null; avatarUrl?: string | null };
export type ClanSort = "all" | "top" | "trending";

export type Person = { id: string; name: string; username?: string | null; avatarUrl: string | null };

export type ClanSummary = {
  id: string;
  slug: string;
  name: string;
  domain: string | null;
  description: string;
  avatarUrl: string | null;
  memberCount: number;
  roomCount?: number;
  solutionCount?: number;
  createdAt: Date;
};

export type ClanRole = "owner" | "member";
/** How the viewer relates to a Clan: null means not involved. */
export type Membership = ClanRole | "pending" | null;

export type ClanView = ClanSummary & {
  owner: Person;
  members: Person[];
  /** Join requests waiting for a decision. Only filled in for the Owner. */
  pending: Person[];
  viewer: Membership;
};

export type ClanRefusal = "not_found" | "not_owner" | "already_in" | "already_requested" | "not_member" | "owner_cannot_leave";
export type CreateClanResult = { ok: true; clan: ClanSummary } | { ok: false; errors: Record<string, string> };
export type ClanActionResult = { ok: true } | { ok: false; reason: ClanRefusal };

// ---- Creating ----------------------------------------------------------------------------

const DUPLICATE_NAME = "A Clan with this or a very similar name already exists.";
/** Slugs that would clash with fixed pages under /clans/. */
const RESERVED_SLUGS = new Set(["new"]);

type CleanClan = { name: string; domain: string | null; description: string; avatarUrl: string | null; slug: string };

function validate(input: ClanInput): { ok: true; value: CleanClan } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const name = text(input.name).replace(/\s+/g, " ");
  const domain = text(input.domain).replace(/\s+/g, " ") || null;
  const description = text(input.description);
  const avatarUrl = text(input.avatarUrl) || null;
  // The URL name folds case, spacing and punctuation, so "Bus Fixers" and "bus-fixers!" are one Clan.
  const slug = normaliseTag(name);

  if (name.length < CLAN_LIMITS.name.min) errors.name = `Name needs at least ${CLAN_LIMITS.name.min} characters.`;
  else if (name.length > CLAN_LIMITS.name.max) errors.name = `Name can be at most ${CLAN_LIMITS.name.max} characters.`;
  else if (slug.length < CLAN_LIMITS.name.min) errors.name = "Name needs some letters or numbers.";
  else if (RESERVED_SLUGS.has(slug)) errors.name = "That name is reserved. Please pick another.";
  if (domain && domain.length > CLAN_LIMITS.domain.max) errors.domain = `Domain can be at most ${CLAN_LIMITS.domain.max} characters.`;
  if (description.length > CLAN_LIMITS.description.max)
    errors.description = `Description can be at most ${CLAN_LIMITS.description.max} characters.`;
  if (avatarUrl && !isHttpsUrl(avatarUrl)) errors.avatarUrl = "Avatar must be an https image link.";

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { name, domain, description, avatarUrl, slug } };
}

/** https only: an http image would be blocked as mixed content on the https site and silently not show. */
function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

/** Creates a Clan with the creator as its Owner. */
export async function createClan(db: Db, ownerId: string, raw: ClanInput): Promise<CreateClanResult> {
  if (await isSuspended(db, ownerId)) return { ok: false, errors: { name: SUSPENDED_MESSAGE } };
  const checked = validate(raw);
  if (!checked.ok) return checked;
  const { slug, name, domain, description, avatarUrl } = checked.value;

  try {
    const clan = await db.transaction(async (tx) => {
      const [row] = await tx.insert(clans).values({ slug, name, domain, description, avatarUrl, ownerId }).returning();
      await tx.insert(clanMembers).values({ clanId: row.id, userId: ownerId, status: "active" });
      await createGeneralRoom(tx, row.id, ownerId);
      return row;
    });
    return { ok: true, clan: { ...summaryOf(clan), memberCount: 1 } };
  } catch (error) {
    // Two people picked the same name at once, or it already existed: the unique slug says no.
    if (pgCode(error) === "23505") return { ok: false, errors: { name: DUPLICATE_NAME } };
    throw error;
  }
}

type ClanRow = typeof clans.$inferSelect;
const summaryOf = (c: ClanRow): Omit<ClanSummary, "memberCount"> => ({
  id: c.id,
  slug: c.slug,
  name: c.name,
  domain: c.domain ?? null,
  description: c.description,
  avatarUrl: c.avatarUrl,
  createdAt: c.createdAt,
});
const personOf = (u: typeof users.$inferSelect): Person => ({ id: u.id, name: u.name, avatarUrl: u.avatarUrl });

// ---- Reading -----------------------------------------------------------------------------
// The Owner is whoever clans.owner_id says; membership rows only say who is in or waiting.

export async function getClan(db: Db, slug: string, viewerId: string | null): Promise<ClanView | null> {
  const [found] = await db
    .select({ clan: clans, owner: users })
    .from(clans)
    .innerJoin(users, eq(users.id, clans.ownerId))
    .where(eq(clans.slug, slug));
  if (!found) return null;
  const { clan, owner } = found;

  const rows = await db
    .select({ user: users, status: clanMembers.status })
    .from(clanMembers)
    .innerJoin(users, eq(users.id, clanMembers.userId))
    .where(eq(clanMembers.clanId, clan.id))
    .orderBy(asc(clanMembers.createdAt), asc(users.name));

  const mine = viewerId ? rows.find((r) => r.user.id === viewerId) : undefined;
  const viewer: Membership =
    viewerId === clan.ownerId ? "owner" : !mine ? null : mine.status === "pending" ? "pending" : "member";
  const active = rows.filter((r) => r.status === "active");

  return {
    ...summaryOf(clan),
    memberCount: active.length,
    owner: personOf(owner),
    members: active.filter((r) => r.user.id !== clan.ownerId).map((r) => personOf(r.user)),
    pending: viewer === "owner" ? rows.filter((r) => r.status === "pending").map((r) => personOf(r.user)) : [],
    viewer,
  };
}

const activeCount = (db: Db) =>
  db
    .select({ clanId: clanMembers.clanId, memberCount: count().as("member_count") })
    .from(clanMembers)
    .where(eq(clanMembers.status, "active"))
    .groupBy(clanMembers.clanId)
    .as("counts");

const CLAN_TRENDING_DAYS = 7;

/**
 * Lists Clans with optional search (`query`), problem domain filtering (`domain`), and ranking
 * mode (`sort`: `"all"` A–Z, `"top"` by solutions/rooms/members, `"trending"` by 7-day activity).
 */
export async function listClans(db: Db, options: { query?: string; domain?: string; sort?: ClanSort } = {}): Promise<ClanSummary[]> {
  const counts = activeCount(db);
  const query = (options.query ?? "").trim().replace(/\s+/g, " ").slice(0, 100);
  const domain = (options.domain ?? "").trim().replace(/\s+/g, " ").slice(0, CLAN_LIMITS.domain.max);
  const sort: ClanSort = options.sort === "top" || options.sort === "trending" ? options.sort : "all";
  const like = (text: string) => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

  const roomStats = db
    .select({ clanId: rooms.clanId, roomCount: count().as("room_count") })
    .from(rooms)
    .where(eq(rooms.kind, "problem"))
    .groupBy(rooms.clanId)
    .as("room_stats");

  const solutionStats = db
    .select({ clanId: solutions.clanId, solutionCount: count().as("solution_count") })
    .from(solutions)
    .where(isNull(solutions.hiddenAt))
    .groupBy(solutions.clanId)
    .as("solution_stats");

  const since = sql`now() - make_interval(days => ${CLAN_TRENDING_DAYS})`;
  const recentMemberStats = db
    .select({ clanId: clanMembers.clanId, recentMembers: count().as("recent_members") })
    .from(clanMembers)
    .where(and(eq(clanMembers.status, "active"), gt(clanMembers.createdAt, since)))
    .groupBy(clanMembers.clanId)
    .as("recent_member_stats");

  const recentRoomStats = db
    .select({ clanId: rooms.clanId, recentRooms: count().as("recent_rooms") })
    .from(rooms)
    .where(and(eq(rooms.kind, "problem"), gt(rooms.createdAt, since)))
    .groupBy(rooms.clanId)
    .as("recent_room_stats");

  const recentSolutionStats = db
    .select({ clanId: solutions.clanId, recentSolutions: count().as("recent_solutions") })
    .from(solutions)
    .where(and(isNull(solutions.hiddenAt), gt(solutions.createdAt, since)))
    .groupBy(solutions.clanId)
    .as("recent_solution_stats");

  const recentMessageStats = db
    .select({ clanId: rooms.clanId, recentMessages: count().as("recent_messages") })
    .from(messages)
    .innerJoin(rooms, eq(rooms.id, messages.roomId))
    .where(and(isNull(messages.hiddenAt), gt(messages.createdAt, since)))
    .groupBy(rooms.clanId)
    .as("recent_message_stats");

  const words = query ? [...new Set(query.split(" "))].slice(0, 8) : [];
  const queryCond = words.length
    ? or(...words.flatMap((w) => [ilike(clans.name, like(w)), ilike(clans.description, like(w)), ilike(clans.domain, like(w))]))
    : undefined;

  const domainTag = domain ? normaliseTag(domain) : "";
  const domainCond = domain
    ? or(
        ilike(clans.domain, like(domain)),
        ilike(clans.name, like(domain)),
        ilike(clans.description, like(domain)),
        sql`exists (
          select 1
          from ${rooms} r
          join ${problemTags} pt on pt.problem_id = r.problem_id
          join ${tags} t on t.id = pt.tag_id
          where r.clan_id = ${clans.id} and (t.name ilike ${like(domain)}${domainTag ? sql` or t.name = ${domainTag}` : sql``})
        )`,
      )
    : undefined;

  const where = and(queryCond, domainCond);
  const rc = sql<number>`coalesce(${roomStats.roomCount}, 0)`;
  const sc = sql<number>`coalesce(${solutionStats.solutionCount}, 0)`;
  const topScore = sql<number>`(${sc} * 5 + ${rc} * 3 + ${counts.memberCount})`;
  const trendingScore = sql<number>`(coalesce(${recentSolutionStats.recentSolutions}, 0) * 4 + coalesce(${recentRoomStats.recentRooms}, 0) * 4 + coalesce(${recentMemberStats.recentMembers}, 0) * 3 + coalesce(${recentMessageStats.recentMessages}, 0))`;

  const orderBy =
    sort === "top"
      ? [desc(topScore), desc(counts.memberCount), asc(clans.name)]
      : sort === "trending"
        ? [desc(trendingScore), desc(counts.memberCount), desc(clans.createdAt), asc(clans.name)]
        : [...(query ? [desc(sql`${clans.name} ilike ${like(query)}`)] : []), asc(clans.name)];

  const rows = await db
    .select({
      clan: clans,
      memberCount: counts.memberCount,
      roomCount: rc,
      solutionCount: sc,
    })
    .from(clans)
    .innerJoin(counts, eq(counts.clanId, clans.id))
    .leftJoin(roomStats, eq(roomStats.clanId, clans.id))
    .leftJoin(solutionStats, eq(solutionStats.clanId, clans.id))
    .leftJoin(recentMemberStats, eq(recentMemberStats.clanId, clans.id))
    .leftJoin(recentRoomStats, eq(recentRoomStats.clanId, clans.id))
    .leftJoin(recentSolutionStats, eq(recentSolutionStats.clanId, clans.id))
    .leftJoin(recentMessageStats, eq(recentMessageStats.clanId, clans.id))
    .where(where)
    .orderBy(...orderBy);

  return rows.map((r) => ({
    ...summaryOf(r.clan),
    memberCount: Number(r.memberCount),
    roomCount: Number(r.roomCount),
    solutionCount: Number(r.solutionCount),
  }));
}

/** Available domain suggestions for the Clan domain filter and create form. */
export async function listClanDomains(db: Db): Promise<string[]> {
  const [interestRows, clanRows] = await Promise.all([
    db.select({ name: interests.name }).from(interests).orderBy(asc(interests.sortOrder), asc(interests.name)),
    db.selectDistinct({ domain: clans.domain }).from(clans),
  ]);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const name of [...interestRows.map((r) => r.name), ...clanRows.map((r) => r.domain ?? "")]) {
    const clean = name.trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

/** The Clans a person belongs to, with their role in each. */
export async function clansOf(db: Db, userId: string): Promise<(ClanSummary & { role: ClanRole })[]> {
  const counts = activeCount(db);
  const rows = await db
    .select({ clan: clans, memberCount: counts.memberCount })
    .from(clanMembers)
    .innerJoin(clans, eq(clans.id, clanMembers.clanId))
    .innerJoin(counts, eq(counts.clanId, clans.id))
    .where(and(eq(clanMembers.userId, userId), eq(clanMembers.status, "active")))
    .orderBy(asc(clans.name));
  return rows.map((r) => ({
    ...summaryOf(r.clan),
    memberCount: Number(r.memberCount),
    role: r.clan.ownerId === userId ? "owner" : "member",
  }));
}

// ---- Joining and leaving -------------------------------------------------------------------

export async function requestToJoin(db: Db, userId: string, clanId: string): Promise<ClanActionResult> {
  if (!isUuid(clanId)) return { ok: false, reason: "not_found" };
  const [existing] = await db
    .select({ status: clanMembers.status })
    .from(clanMembers)
    .where(and(eq(clanMembers.clanId, clanId), eq(clanMembers.userId, userId)));
  if (existing) return { ok: false, reason: existing.status === "active" ? "already_in" : "already_requested" };

  try {
    await db.insert(clanMembers).values({ clanId, userId, status: "pending" });
  } catch (error) {
    if (pgCode(error) === "23505") return { ok: false, reason: "already_requested" }; // double click
    if (pgCode(error) === "23503") return { ok: false, reason: "not_found" }; // no such Clan
    throw error;
  }
  const [clan] = await db.select({ ownerId: clans.ownerId, slug: clans.slug, name: clans.name }).from(clans).where(eq(clans.id, clanId));
  if (clan) {
    await notify(db, clan.ownerId, {
      type: "join_request",
      actorId: userId,
      text: `${await personName(db, userId)} asks to join ${clan.name}`,
      href: `/clans/${clan.slug}#requests-heading`,
    });
  }
  return { ok: true };
}

/** A Member leaves (or a requester withdraws). The Owner cannot leave: the Clan would have nobody in charge. */
export async function leaveClan(db: Db, userId: string, clanId: string): Promise<ClanActionResult> {
  if (!isUuid(clanId)) return { ok: false, reason: "not_member" };
  const [row] = await db
    .select({ ownerId: clans.ownerId })
    .from(clanMembers)
    .innerJoin(clans, eq(clans.id, clanMembers.clanId))
    .where(and(eq(clanMembers.clanId, clanId), eq(clanMembers.userId, userId)));
  if (!row) return { ok: false, reason: "not_member" };
  if (row.ownerId === userId) return { ok: false, reason: "owner_cannot_leave" };
  await db.delete(clanMembers).where(and(eq(clanMembers.clanId, clanId), eq(clanMembers.userId, userId)));
  return { ok: true };
}

// ---- Owner-only -----------------------------------------------------------------------------
// Each action first checks the caller owns the Clan, then changes exactly the row it means to.

const memberRow = (clanId: string, userId: string, status: "pending" | "active") =>
  and(eq(clanMembers.clanId, clanId), eq(clanMembers.userId, userId), eq(clanMembers.status, status));

export async function approveJoin(db: Db, ownerId: string, clanId: string, userId: string): Promise<ClanActionResult> {
  const check = await ownerCheck(db, ownerId, clanId);
  if (!check.ok) return check;
  const updated = await db
    .update(clanMembers)
    .set({ status: "active" })
    .where(memberRow(clanId, userId, "pending"))
    .returning({ userId: clanMembers.userId });
  if (updated.length === 0) return { ok: false, reason: "not_found" };
  const [clan] = await db.select({ slug: clans.slug, name: clans.name }).from(clans).where(eq(clans.id, clanId));
  if (clan) {
    await notify(db, userId, { type: "join_approved", actorId: ownerId, text: `You're now a member of ${clan.name}`, href: `/clans/${clan.slug}` });
  }
  return { ok: true };
}

export async function rejectJoin(db: Db, ownerId: string, clanId: string, userId: string): Promise<ClanActionResult> {
  const check = await ownerCheck(db, ownerId, clanId);
  if (!check.ok) return check;
  const removed = await db.delete(clanMembers).where(memberRow(clanId, userId, "pending")).returning({ userId: clanMembers.userId });
  return removed.length ? { ok: true } : { ok: false, reason: "not_found" };
}

/** Removes a Member. The Owner cannot be removed, not even by themselves. */
export async function removeMember(db: Db, ownerId: string, clanId: string, userId: string): Promise<ClanActionResult> {
  const check = await ownerCheck(db, ownerId, clanId);
  if (!check.ok) return check;
  if (userId === check.ownerId) return { ok: false, reason: "not_found" };
  const removed = await db.delete(clanMembers).where(memberRow(clanId, userId, "active")).returning({ userId: clanMembers.userId });
  return removed.length ? { ok: true } : { ok: false, reason: "not_found" };
}

// ---- Avatar upload (Owner only) ------------------------------------------------------------------

export { AVATAR_LIMITS };

export type AvatarResult =
  | { ok: true; previousKey: string | null }
  | { ok: false; reason: "not_found" | "not_owner" | "type" | "size" };

/**
 * The Owner sets the Clan's picture from an uploaded image (bytes already stored under
 * `storageKey`). Returns the previous stored key so the caller can delete those bytes.
 */
export async function setClanAvatar(
  db: Db,
  callerId: string,
  clanId: string,
  file: { contentType: string; size: number; storageKey: string },
): Promise<AvatarResult> {
  if (!(AVATAR_LIMITS.types as readonly string[]).includes(file.contentType)) return { ok: false, reason: "type" };
  if (file.size <= 0 || file.size > AVATAR_LIMITS.maxBytes) return { ok: false, reason: "size" };
  const check = await ownerCheck(db, callerId, clanId);
  if (!check.ok) return check;
  const [before] = await db.select({ slug: clans.slug, key: clans.avatarStorageKey }).from(clans).where(eq(clans.id, clanId));
  // The page shows it through our own route; the version number busts browser caches on change.
  await db
    .update(clans)
    .set({ avatarStorageKey: file.storageKey, avatarUrl: `/clans/${before.slug}/avatar?v=${Date.now()}`, updatedAt: new Date() })
    .where(eq(clans.id, clanId));
  return { ok: true, previousKey: before.key };
}

/** The stored avatar of a Clan, by slug, for the image route. Null when it uses a link or has none. */
export async function clanAvatarFile(db: Db, slug: string): Promise<string | null> {
  const [row] = await db.select({ key: clans.avatarStorageKey }).from(clans).where(eq(clans.slug, slug));
  return row?.key ?? null;
}
