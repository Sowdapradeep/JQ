import { and, asc, count, eq, inArray, isNull, sql } from "drizzle-orm";
import { schema, type Db } from "./db";
import { checkFile, type FileMeta } from "./files";
import { isUuid } from "./ids";
import { getSettings, type Settings } from "./settings";
import { normaliseText } from "./text";
import { isSuspended, SUSPENDED_MESSAGE } from "./users";
import { recordActivity } from "./trending";
import { notify, notifyMany, peopleWhoFace, personName, problemTitle } from "./notifications";

/**
 * Solutions, Survivors and stars.
 *
 * - Proposing a Solution makes its author (or the Clan it was proposed for) a **Survivor**.
 * - Anyone can star a Solution once. The star is **faced** if the starrer has said "I face this
 *   too" on that Problem when starring, otherwise **normal**.
 * - The author and members of the Solution's Clan can't star it (no starring yourself up).
 * - A Solution with ≥ `starred_min_faced` faced stars **and** ≥ `starred_min_normal` normal stars
 *   makes its Survivor a **Starred Survivor**, and the Problem shows **Solved** (it still accepts
 *   more Solutions).
 * - The star glows brighter with more stars: `intensity` 0–5 from the total.
 */

const { solutions, solutionStars, solutionFiles, clanMembers } = schema;

export const SOLUTION_LIMITS = { body: { min: 20, max: 5000 }, links: 5, files: 5 } as const;
export const SOLUTION_ACTIVITY = "solution";
/** Total stars at which the star reaches each brightness level 1–5. */
export const INTENSITY_STEPS = [1, 3, 6, 12, 20] as const;

export type SolutionInput = { body: string; links?: string[]; clanId?: string | null };
export type StarKind = "faced" | "normal";

export type SolutionFileView = { id: string; name: string; contentType: string; size: number };
export type SolutionView = {
  id: string;
  problemId: string;
  body: string;
  links: string[];
  author: { id: string; name: string; avatarUrl: string | null };
  clan: { id: string; slug: string; name: string } | null;
  files: SolutionFileView[];
  stars: { faced: number; normal: number; total: number };
  /** Derived from the star counts and current thresholds. */
  starred: boolean;
  intensity: number;
  /** The viewer's own star, if any. */
  myStar: StarKind | null;
  /** Whether the viewer may star it (signed in, not the author, not in its Clan). */
  canStar: boolean;
  createdAt: Date;
};

export type ProposeResult = { ok: true; solutionId: string } | { ok: false; errors: Record<string, string> } | { ok: false; reason: "not_found" };

export const intensityOf = (total: number) => INTENSITY_STEPS.filter((step) => total >= step).length;
export const isStarred = (s: { faced: number; normal: number }, settings: Settings) =>
  s.faced >= settings.starred_min_faced && s.normal >= settings.starred_min_normal;

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

async function activeMember(db: Db, userId: string, clanId: string) {
  const [row] = await db
    .select({ id: clanMembers.userId })
    .from(clanMembers)
    .where(and(eq(clanMembers.clanId, clanId), eq(clanMembers.userId, userId), eq(clanMembers.status, "active")));
  return Boolean(row);
}

/** Propose a Solution, optionally on behalf of a Clan the author belongs to. */
export async function proposeSolution(db: Db, userId: string, problemId: string, input: SolutionInput): Promise<ProposeResult> {
  if (await isSuspended(db, userId)) return { ok: false, errors: { body: SUSPENDED_MESSAGE } };
  const errors: Record<string, string> = {};
  const body = normaliseText(input.body);
  if (body.length < SOLUTION_LIMITS.body.min) errors.body = `Describe the solution in at least ${SOLUTION_LIMITS.body.min} characters.`;
  else if (body.length > SOLUTION_LIMITS.body.max) errors.body = `A solution can be at most ${SOLUTION_LIMITS.body.max} characters.`;
  const links = [...new Set((input.links ?? []).map((l) => (typeof l === "string" ? l.trim() : "")).filter(Boolean))];
  if (links.length > SOLUTION_LIMITS.links) errors.links = `Add at most ${SOLUTION_LIMITS.links} links.`;
  else if (links.some((l) => !isHttpsUrl(l))) errors.links = "Links must start with https://.";
  const clanId = input.clanId || null;
  if (clanId && !(isUuid(clanId) && (await activeMember(db, userId, clanId)))) errors.clanId = "You can only propose for a Clan you are a member of.";
  if (Object.keys(errors).length) return { ok: false, errors };

  if (!isUuid(problemId)) return { ok: false, reason: "not_found" };
  const [problem] = await db.select({ id: schema.problems.id }).from(schema.problems).where(eq(schema.problems.id, problemId));
  if (!problem) return { ok: false, reason: "not_found" };

  const [row] = await db.insert(solutions).values({ problemId, authorId: userId, clanId, body, links }).returning({ id: solutions.id });
  await recordActivity(db, { problemId, kind: SOLUTION_ACTIVITY, actorId: userId });
  await notifyMany(db, await peopleWhoFace(db, problemId, userId), {
    type: "new_solution",
    actorId: userId,
    // An invitation, not just news: the people who face it decide whether it works (their stars).
    text: `${await personName(db, userId)} proposed a fix for “${await problemTitle(db, problemId)}”. Try it, and star it if it works for you.`,
    href: `/problems/${problemId}#solution-${row.id}`,
  });
  return { ok: true, solutionId: row.id };
}

/** The author may remove their own Solution. Returns the storage keys of its files to delete. */
export async function deleteSolution(db: Db, userId: string, solutionId: string): Promise<{ ok: true; storageKeys: string[] } | { ok: false }> {
  if (!isUuid(solutionId)) return { ok: false };
  const files = await db
    .select({ key: solutionFiles.storageKey })
    .from(solutionFiles)
    .innerJoin(solutions, eq(solutions.id, solutionFiles.solutionId))
    .where(and(eq(solutions.id, solutionId), eq(solutions.authorId, userId)));
  const deleted = await db.delete(solutions).where(and(eq(solutions.id, solutionId), eq(solutions.authorId, userId))).returning({ problemId: solutions.problemId });
  if (deleted.length === 0) return { ok: false };
  return { ok: true, storageKeys: files.map((f) => f.key) };
}

/** Star counts per Solution, for a set of Solutions. */
async function starCounts(db: Db, solutionIds: string[]) {
  const counts = new Map<string, { faced: number; normal: number; total: number }>();
  if (solutionIds.length === 0) return counts;
  const rows = await db
    .select({ id: solutionStars.solutionId, kind: solutionStars.kind, n: count() })
    .from(solutionStars)
    .where(inArray(solutionStars.solutionId, solutionIds))
    .groupBy(solutionStars.solutionId, solutionStars.kind);
  for (const r of rows) {
    const c = counts.get(r.id) ?? { faced: 0, normal: 0, total: 0 };
    c[r.kind] = Number(r.n);
    c.total = c.faced + c.normal;
    counts.set(r.id, c);
  }
  return counts;
}

/** Problems (of the given ones) that have at least one Starred Survivor Solution: their status is Solved. */
export async function solvedProblemIds(db: Db, problemIds: string[], settings: Settings): Promise<Set<string>> {
  if (problemIds.length === 0) return new Set();
  const faced = sql<number>`count(*) filter (where ${solutionStars.kind} = 'faced')`;
  const normal = sql<number>`count(*) filter (where ${solutionStars.kind} = 'normal')`;
  const rows = await db
    .select({ problemId: solutions.problemId })
    .from(solutions)
    .innerJoin(solutionStars, eq(solutionStars.solutionId, solutions.id))
    .where(and(inArray(solutions.problemId, problemIds), isNull(solutions.hiddenAt)))
    .groupBy(solutions.id, solutions.problemId)
    .having(sql`${faced} >= ${settings.starred_min_faced} and ${normal} >= ${settings.starred_min_normal}`);
  return new Set(rows.map((r) => r.problemId));
}

/** Solutions to a Problem, oldest first, with stars from the viewer's point of view. */
export async function listSolutions(db: Db, problemId: string, viewerId: string | null): Promise<SolutionView[]> {
  if (!isUuid(problemId)) return [];
  const u = schema.users;
  const c = schema.clans;
  const rows = await db
    .select({ s: solutions, author: { id: u.id, name: u.name, avatarUrl: u.avatarUrl }, clan: { id: c.id, slug: c.slug, name: c.name } })
    .from(solutions)
    .innerJoin(u, eq(u.id, solutions.authorId))
    .leftJoin(c, eq(c.id, solutions.clanId))
    .where(and(eq(solutions.problemId, problemId), isNull(solutions.hiddenAt)))
    .orderBy(asc(solutions.createdAt), asc(solutions.id));
  const ids = rows.map((r) => r.s.id);
  const clanIds = [...new Set(rows.map((r) => r.s.clanId).filter((x): x is string => Boolean(x)))];
  const [counts, settings, files, myStars, myClans] = await Promise.all([
    starCounts(db, ids),
    getSettings(db),
    ids.length ? db.select().from(solutionFiles).where(inArray(solutionFiles.solutionId, ids)).orderBy(asc(solutionFiles.createdAt)) : Promise.resolve([]),
    viewerId && ids.length
      ? db.select({ id: solutionStars.solutionId, kind: solutionStars.kind }).from(solutionStars).where(and(eq(solutionStars.userId, viewerId), inArray(solutionStars.solutionId, ids)))
      : Promise.resolve([]),
    viewerId && clanIds.length
      ? db
          .select({ id: clanMembers.clanId })
          .from(clanMembers)
          .where(and(eq(clanMembers.userId, viewerId), eq(clanMembers.status, "active"), inArray(clanMembers.clanId, clanIds)))
      : Promise.resolve([]),
  ]);
  const mine = new Map(myStars.map((s) => [s.id, s.kind]));
  const inClan = new Set(myClans.map((m) => m.id));
  return rows.map(({ s, author, clan }) => {
    const stars = counts.get(s.id) ?? { faced: 0, normal: 0, total: 0 };
    return {
      id: s.id,
      problemId: s.problemId,
      body: s.body,
      links: s.links,
      author,
      clan: clan?.id ? clan : null,
      files: files.filter((f) => f.solutionId === s.id).map((f) => ({ id: f.id, name: f.name, contentType: f.contentType, size: f.size })),
      stars,
      starred: isStarred(stars, settings),
      intensity: intensityOf(stars.total),
      myStar: mine.get(s.id) ?? null,
      canStar: Boolean(viewerId) && viewerId !== s.authorId && !(s.clanId && inClan.has(s.clanId)),
      createdAt: s.createdAt,
    };
  });
}

export type StarResult = { ok: true; kind: StarKind } | { ok: false; reason: "not_found" | "own_solution" | "own_clan" };

/** Stars a Solution. The kind is decided now: faced if the starrer faces the Problem. Starring twice keeps the first star. */
export async function starSolution(db: Db, userId: string, solutionId: string): Promise<StarResult> {
  if (!isUuid(solutionId)) return { ok: false, reason: "not_found" };
  const [s] = await db.select().from(solutions).where(eq(solutions.id, solutionId));
  if (!s) return { ok: false, reason: "not_found" };
  if (s.authorId === userId) return { ok: false, reason: "own_solution" };
  if (s.clanId && (await activeMember(db, userId, s.clanId))) return { ok: false, reason: "own_clan" };

  const [faces] = await db
    .select({ id: schema.contributions.id })
    .from(schema.contributions)
    .where(and(eq(schema.contributions.problemId, s.problemId), eq(schema.contributions.userId, userId)));
  const kind: StarKind = faces ? "faced" : "normal";
  const [inserted] = await db.insert(solutionStars).values({ solutionId, userId, kind }).onConflictDoNothing().returning({ kind: solutionStars.kind });
  if (inserted) {
    await notify(db, s.authorId, {
      type: "solution_starred",
      actorId: userId,
      text: `${await personName(db, userId)} starred your solution to “${await problemTitle(db, s.problemId)}”`,
      href: `/problems/${s.problemId}#solution-${solutionId}`,
    });
    return { ok: true, kind: inserted.kind };
  }
  const [existing] = await db.select({ kind: solutionStars.kind }).from(solutionStars).where(and(eq(solutionStars.solutionId, solutionId), eq(solutionStars.userId, userId)));
  return { ok: true, kind: existing.kind };
}

export async function unstarSolution(db: Db, userId: string, solutionId: string): Promise<void> {
  if (!isUuid(solutionId)) return;
  await db.delete(solutionStars).where(and(eq(solutionStars.solutionId, solutionId), eq(solutionStars.userId, userId)));
}

export type Survivor = { kind: "person" | "clan"; id: string; name: string; href: string; starred: boolean; solutions: number };

/** Everyone credited for a Problem: Clans for Solutions proposed on their behalf, people otherwise. Starred first. */
export async function listSurvivors(db: Db, problemId: string): Promise<Survivor[]> {
  const views = await listSolutions(db, problemId, null);
  const byKey = new Map<string, Survivor>();
  for (const v of views) {
    const key = v.clan ? `clan:${v.clan.id}` : `person:${v.author.id}`;
    const entry =
      byKey.get(key) ??
      (v.clan
        ? { kind: "clan" as const, id: v.clan.id, name: v.clan.name, href: `/clans/${v.clan.slug}`, starred: false, solutions: 0 }
        : { kind: "person" as const, id: v.author.id, name: v.author.name, href: `/people/${v.author.id}`, starred: false, solutions: 0 });
    entry.solutions++;
    entry.starred ||= v.starred;
    byKey.set(key, entry);
  }
  return [...byKey.values()].sort((a, b) => Number(b.starred) - Number(a.starred) || a.name.localeCompare(b.name));
}

// ---- Files on a Solution (author only) -----------------------------------------------------

export type SolutionFileResult = { ok: true } | { ok: false; error: "not_found" | "limit" | string };

/** Records a file whose bytes are already stored under `storageKey`. */
export async function addSolutionFile(db: Db, userId: string, solutionId: string, input: FileMeta & { storageKey: string }): Promise<SolutionFileResult> {
  const checked = checkFile(input);
  if (!checked.ok) return { ok: false, error: checked.error };
  if (!isUuid(solutionId)) return { ok: false, error: "not_found" };
  const [owner] = await db.select({ id: solutions.id }).from(solutions).where(and(eq(solutions.id, solutionId), eq(solutions.authorId, userId)));
  if (!owner) return { ok: false, error: "not_found" };
  const [{ n }] = await db.select({ n: count() }).from(solutionFiles).where(eq(solutionFiles.solutionId, solutionId));
  if (n >= SOLUTION_LIMITS.files) return { ok: false, error: "limit" };
  await db.insert(solutionFiles).values({ solutionId, ...checked.value, storageKey: input.storageKey });
  return { ok: true };
}

/** A Solution file for download. Solutions are public, like their Problems. */
export async function getSolutionFile(db: Db, solutionId: string, fileId: string) {
  if (!isUuid(solutionId) || !isUuid(fileId)) return null;
  const [file] = await db.select().from(solutionFiles).where(and(eq(solutionFiles.id, fileId), eq(solutionFiles.solutionId, solutionId)));
  return file ?? null;
}

/** The Problem a Solution belongs to (for building URLs). */
export async function solutionProblemId(db: Db, solutionId: string): Promise<string | null> {
  if (!isUuid(solutionId)) return null;
  const [row] = await db.select({ problemId: solutions.problemId }).from(solutions).where(eq(solutions.id, solutionId));
  return row?.problemId ?? null;
}
