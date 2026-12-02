import { and, desc, eq, isNull } from "drizzle-orm";
import { schema, type Db } from "./db";
import { tokens } from "./embeddings";
import { isUuid, loadProblemViews, normaliseTag, type ProblemView } from "./problems";
import type { Person } from "./clans";

/**
 * Follows and the For-you feed.
 *
 * For-you ranks recent Problems for one person:
 *   +4  posted by someone they follow
 *   +3  per tag they follow
 *   +2  per tag that matches one of their interests, +1 per tag matching a skill
 *   +0…1 recency (today 1, fading to 0 over FOR_YOU_WINDOW_DAYS)
 * Someone who follows nobody still gets a useful feed from their skills, interests and recency.
 * Their own Problems are left out (they know about those).
 */

const { userFollows, tagFollows, tags } = schema;

export const FOR_YOU_WINDOW_DAYS = 60;
const CANDIDATES = 400;

export type FollowResult = { ok: true } | { ok: false; reason: "not_found" | "self" };

export async function followUser(db: Db, followerId: string, followeeId: string): Promise<FollowResult> {
  if (!isUuid(followeeId)) return { ok: false, reason: "not_found" };
  if (followerId === followeeId) return { ok: false, reason: "self" };
  const [exists] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.id, followeeId));
  if (!exists) return { ok: false, reason: "not_found" };
  await db.insert(userFollows).values({ followerId, followeeId }).onConflictDoNothing();
  return { ok: true };
}

export async function unfollowUser(db: Db, followerId: string, followeeId: string): Promise<void> {
  if (!isUuid(followeeId)) return;
  await db.delete(userFollows).where(and(eq(userFollows.followerId, followerId), eq(userFollows.followeeId, followeeId)));
}

/** Follows an existing tag (by name, any spelling: " Public Transport" → "public-transport"). */
export async function followTag(db: Db, userId: string, rawName: string): Promise<FollowResult> {
  const name = normaliseTag(rawName);
  const [tag] = name ? await db.select({ id: tags.id }).from(tags).where(eq(tags.name, name)) : [];
  if (!tag) return { ok: false, reason: "not_found" };
  await db.insert(tagFollows).values({ userId, tagId: tag.id }).onConflictDoNothing();
  return { ok: true };
}

export async function unfollowTag(db: Db, userId: string, rawName: string): Promise<void> {
  const [tag] = await db.select({ id: tags.id }).from(tags).where(eq(tags.name, normaliseTag(rawName)));
  if (tag) await db.delete(tagFollows).where(and(eq(tagFollows.userId, userId), eq(tagFollows.tagId, tag.id)));
}

export type FollowInfo = { followers: Person[]; following: Person[]; tags: string[] };

/** Who follows this person, whom they follow, and the tags they follow. */
export async function getFollowInfo(db: Db, userId: string): Promise<FollowInfo> {
  const u = schema.users;
  const person = { id: u.id, name: u.name, avatarUrl: u.avatarUrl };
  const [followers, following, followed] = await Promise.all([
    db.select(person).from(userFollows).innerJoin(u, eq(u.id, userFollows.followerId)).where(eq(userFollows.followeeId, userId)).orderBy(desc(userFollows.createdAt)),
    db.select(person).from(userFollows).innerJoin(u, eq(u.id, userFollows.followeeId)).where(eq(userFollows.followerId, userId)).orderBy(desc(userFollows.createdAt)),
    db.select({ name: tags.name }).from(tagFollows).innerJoin(tags, eq(tags.id, tagFollows.tagId)).where(eq(tagFollows.userId, userId)).orderBy(tags.name),
  ]);
  return { followers, following, tags: followed.map((t) => t.name) };
}

export async function isFollowing(db: Db, followerId: string, followeeId: string): Promise<boolean> {
  if (!isUuid(followeeId)) return false;
  const [row] = await db
    .select({ id: userFollows.followeeId })
    .from(userFollows)
    .where(and(eq(userFollows.followerId, followerId), eq(userFollows.followeeId, followeeId)));
  return Boolean(row);
}

export async function isFollowingTag(db: Db, userId: string, rawName: string): Promise<boolean> {
  const [row] = await db
    .select({ id: tags.id })
    .from(tagFollows)
    .innerJoin(tags, eq(tags.id, tagFollows.tagId))
    .where(and(eq(tagFollows.userId, userId), eq(tags.name, normaliseTag(rawName))));
  return Boolean(row);
}

/** Word stems of picked skill or interest names ("Jobs and work" → job, work), to match against tags. */
async function pickStems(db: Db, userId: string) {
  const [interestRows, skillRows] = await Promise.all([
    db.select({ name: schema.interests.name }).from(schema.userInterests).innerJoin(schema.interests, eq(schema.interests.id, schema.userInterests.interestId)).where(eq(schema.userInterests.userId, userId)),
    db.select({ name: schema.skills.name }).from(schema.userSkills).innerJoin(schema.skills, eq(schema.skills.id, schema.userSkills.skillId)).where(eq(schema.userSkills.userId, userId)),
  ]);
  return {
    interests: new Set(interestRows.flatMap((r) => tokens(r.name))),
    skills: new Set(skillRows.flatMap((r) => tokens(r.name))),
  };
}

export type ForYouItem = { problem: ProblemView; reasons: ("following" | "tag" | "interest" | "skill")[] };

/** The For-you feed: recent Problems ranked for this person (see the rule at the top of the file). */
export async function listForYou(db: Db, userId: string, { limit = 30, now = new Date() } = {}): Promise<ForYouItem[]> {
  const since = new Date(now.getTime() - FOR_YOU_WINDOW_DAYS * 864e5);
  const p = schema.problems;
  const [candidates, info, stems] = await Promise.all([
    db.select({ id: p.id }).from(p).orderBy(desc(p.createdAt), desc(p.id)).limit(CANDIDATES),
    getFollowInfo(db, userId),
    pickStems(db, userId),
  ]);
  const views = (
    await loadProblemViews(
      db,
      candidates.map((c) => c.id),
    )
  ).filter((v) => v.author.id !== userId && v.createdAt >= since);

  const followedAuthors = new Set(info.following.map((f) => f.id));
  const followedTags = new Set(info.tags);
  const windowMs = FOR_YOU_WINDOW_DAYS * 864e5;

  return views
    .map((problem) => {
      const reasons: ForYouItem["reasons"] = [];
      let score = Math.max(0, 1 - (now.getTime() - problem.createdAt.getTime()) / windowMs);
      if (followedAuthors.has(problem.author.id)) {
        score += 4;
        reasons.push("following");
      }
      for (const tag of problem.tags) {
        const tagStems = tokens(tag.replace(/-/g, " "));
        if (followedTags.has(tag)) {
          score += 3;
          if (!reasons.includes("tag")) reasons.push("tag");
        } else if (tagStems.some((s) => stems.interests.has(s))) {
          score += 2;
          if (!reasons.includes("interest")) reasons.push("interest");
        } else if (tagStems.some((s) => stems.skills.has(s))) {
          score += 1;
          if (!reasons.includes("skill")) reasons.push("skill");
        }
      }
      return { problem, reasons, score };
    })
    .sort((a, b) => b.score - a.score || b.problem.createdAt.getTime() - a.problem.createdAt.getTime())
    .slice(0, limit)
    .map(({ problem, reasons }) => ({ problem, reasons }));
}

/** A person's public profile data: their Problems and the Problems they face. */
export async function problemsByAuthor(db: Db, userId: string, { limit = 20 } = {}): Promise<ProblemView[]> {
  const p = schema.problems;
  const rows = await db.select({ id: p.id }).from(p).where(eq(p.authorId, userId)).orderBy(desc(p.createdAt)).limit(limit);
  return loadProblemViews(
    db,
    rows.map((r) => r.id),
  );
}

export async function problemsFacedBy(db: Db, userId: string, { limit = 20 } = {}): Promise<ProblemView[]> {
  const c = schema.contributions;
  const rows = await db.select({ id: c.problemId }).from(c).where(eq(c.userId, userId)).orderBy(desc(c.createdAt)).limit(limit);
  return loadProblemViews(
    db,
    rows.map((r) => r.id),
  );
}

/** Problems with one tag, newest first (the tag page). */
export async function problemsWithTag(db: Db, rawName: string, { limit = 40 } = {}): Promise<{ tag: string; problems: ProblemView[] } | null> {
  const name = normaliseTag(rawName);
  const [tag] = name ? await db.select({ id: tags.id, name: tags.name }).from(tags).where(eq(tags.name, name)) : [];
  if (!tag) return null;
  const rows = await db
    .select({ id: schema.problemTags.problemId })
    .from(schema.problemTags)
    .innerJoin(schema.problems, eq(schema.problems.id, schema.problemTags.problemId))
    .where(eq(schema.problemTags.tagId, tag.id))
    .orderBy(desc(schema.problems.createdAt))
    .limit(limit);
  return {
    tag: tag.name,
    problems: await loadProblemViews(
      db,
      rows.map((r) => r.id),
    ),
  };
}

/** Public facts about a person, for their profile page. Null if they don't exist. */
export async function getPerson(db: Db, userId: string) {
  if (!isUuid(userId)) return null;
  const [user] = await db
    .select({
      id: schema.users.id,
      name: schema.users.name,
      username: schema.users.username,
      avatarUrl: schema.users.avatarUrl,
      profession: schema.users.profession,
      organization: schema.users.organization,
      city: schema.users.city,
      country: schema.users.country,
      languages: schema.users.languages,
      yearsOfExperience: schema.users.yearsOfExperience,
      pastWorkExperience: schema.users.pastWorkExperience,
      workedOnProjects: schema.users.workedOnProjects,
      education: schema.users.education,
      otherInterests: schema.users.otherInterests,
      githubUrl: schema.users.githubUrl,
      linkedinUrl: schema.users.linkedinUrl,
      portfolioUrl: schema.users.portfolioUrl,
      createdAt: schema.users.createdAt,
      verifiedAt: schema.users.verifiedAt,
    })
    .from(schema.users)
    .where(eq(schema.users.id, userId));
  return user ?? null;
}


export type FollowedSolution = { id: string; problemId: string; problemTitle: string; body: string; author: Person; createdAt: Date };

/** Recent Solutions by people this person follows (story 6: their Solutions show in the feed). */
export async function solutionsByFollowed(db: Db, userId: string, { limit = 8 } = {}): Promise<FollowedSolution[]> {
  const s = schema.solutions;
  const p = schema.problems;
  const u = schema.users;
  const rows = await db
    .select({ id: s.id, problemId: s.problemId, problemTitle: p.title, body: s.body, createdAt: s.createdAt, author: { id: u.id, name: u.name, avatarUrl: u.avatarUrl } })
    .from(s)
    .innerJoin(userFollows, and(eq(userFollows.followeeId, s.authorId), eq(userFollows.followerId, userId)))
    .innerJoin(p, eq(p.id, s.problemId))
    .innerJoin(u, eq(u.id, s.authorId))
    .where(and(isNull(s.hiddenAt), isNull(p.hiddenAt)))
    .orderBy(desc(s.createdAt))
    .limit(limit);
  return rows;
}
