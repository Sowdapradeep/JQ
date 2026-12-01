import { and, count, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { schema, type Db } from "./db";
import { getSettings } from "./settings";
import { solvedProblemIds } from "./solutions";
import { validatedProblemIds } from "./validation";

/**
 * The community's pulse: what is happening right now, from facts that are already public on
 * problem, Clan and Treasure Hunt pages. Private Room contents (chat, tasks, files) never appear.
 */
export type PulseKind = "posted" | "faced" | "story" | "solution" | "star" | "clan" | "room" | "hunt_posted" | "hunt_done";
export type PulseEvent = { id: string; kind: PulseKind; at: Date; who: string; text: string; href: string };
export type PulseCounts = {
  people: number;
  problems: number;
  facing: number;
  validated: number;
  beingSolved: number;
  solved: number;
  solutions: number;
  clans: number;
  paidJobsDone: number;
};

const PER_KIND = 25;

export async function getPulse(db: Db, { limit = 40 }: { limit?: number } = {}): Promise<{ counts: PulseCounts; events: PulseEvent[]; generatedAt: Date }> {
  const { users, problems: p, contributions: c, solutions: s, solutionStars: st, clans, rooms, preciousProblems: h } = schema;
  const visible = isNull(p.hiddenAt);

  const [posted, faced, sols, stars, newClans, openedRooms, hunts] = await Promise.all([
    db.select({ id: p.id, at: p.createdAt, who: users.name, title: p.title }).from(p).innerJoin(users, eq(users.id, p.authorId)).where(visible).orderBy(desc(p.createdAt)).limit(PER_KIND),
    db
      .select({ id: c.id, at: c.createdAt, who: users.name, title: p.title, problemId: p.id, story: c.experience })
      .from(c)
      .innerJoin(users, eq(users.id, c.userId))
      .innerJoin(p, eq(p.id, c.problemId))
      .where(visible)
      .orderBy(desc(c.createdAt))
      .limit(PER_KIND),
    db
      .select({ id: s.id, at: s.createdAt, who: users.name, title: p.title, problemId: p.id, clan: clans.name })
      .from(s)
      .innerJoin(users, eq(users.id, s.authorId))
      .innerJoin(p, eq(p.id, s.problemId))
      .leftJoin(clans, eq(clans.id, s.clanId))
      .where(and(visible, isNull(s.hiddenAt)))
      .orderBy(desc(s.createdAt))
      .limit(PER_KIND),
    db
      .select({ id: sql<string>`${st.solutionId}::text || ${st.userId}::text`, at: st.createdAt, who: users.name, title: p.title, problemId: p.id, kind: st.kind })
      .from(st)
      .innerJoin(users, eq(users.id, st.userId))
      .innerJoin(s, eq(s.id, st.solutionId))
      .innerJoin(p, eq(p.id, s.problemId))
      .where(visible)
      .orderBy(desc(st.createdAt))
      .limit(PER_KIND),
    db.select({ id: clans.id, at: clans.createdAt, who: users.name, name: clans.name, slug: clans.slug }).from(clans).innerJoin(users, eq(users.id, clans.ownerId)).orderBy(desc(clans.createdAt)).limit(PER_KIND),
    db
      .select({ id: rooms.id, at: rooms.createdAt, who: clans.name, title: p.title, problemId: p.id })
      .from(rooms)
      .innerJoin(clans, eq(clans.id, rooms.clanId))
      .innerJoin(p, eq(p.id, rooms.problemId))
      .where(and(visible, isNotNull(rooms.problemId)))
      .orderBy(desc(rooms.createdAt))
      .limit(PER_KIND),
    db.select({ id: h.id, at: h.createdAt, doneAt: h.completedAt, who: users.name, title: h.title }).from(h).innerJoin(users, eq(users.id, h.posterId)).where(isNull(h.hiddenAt)).orderBy(desc(h.createdAt)).limit(PER_KIND),
  ]);

  const events: PulseEvent[] = [
    ...posted.map((r) => ({ id: `p${r.id}`, kind: "posted" as const, at: r.at, who: r.who, text: `posted “${r.title}”`, href: `/problems/${r.id}` })),
    ...faced.map((r) => ({
      id: `c${r.id}`,
      kind: (r.story ? "story" : "faced") as PulseKind,
      at: r.at,
      who: r.who,
      text: r.story ? `faces “${r.title}” too, and shared what happened` : `faces “${r.title}” too`,
      href: `/problems/${r.problemId}`,
    })),
    ...sols.map((r) => ({ id: `s${r.id}`, kind: "solution" as const, at: r.at, who: r.clan ? `${r.who} (${r.clan})` : r.who, text: `proposed a fix for “${r.title}”`, href: `/problems/${r.problemId}#solution-${r.id}` })),
    ...stars.map((r) => ({
      id: `t${r.id}`,
      kind: "star" as const,
      at: r.at,
      who: r.who,
      text: r.kind === "faced" ? `says the fix for “${r.title}” worked for them` : `starred a fix for “${r.title}”`,
      href: `/problems/${r.problemId}`,
    })),
    ...newClans.map((r) => ({ id: `k${r.id}`, kind: "clan" as const, at: r.at, who: r.who, text: `started the Clan “${r.name}”`, href: `/clans/${r.slug}` })),
    ...openedRooms.map((r) => ({ id: `r${r.id}`, kind: "room" as const, at: r.at, who: r.who, text: `started working on “${r.title}”`, href: `/problems/${r.problemId}` })),
    ...hunts.flatMap((r) => [
      { id: `h${r.id}`, kind: "hunt_posted" as const, at: r.at, who: r.who, text: `posted paid work: “${r.title}”`, href: `/treasure-hunt/${r.id}` },
      ...(r.doneAt ? [{ id: `d${r.id}`, kind: "hunt_done" as const, at: r.doneAt, who: r.who, text: `accepted the finished work on “${r.title}”`, href: `/treasure-hunt/${r.id}` }] : []),
    ]),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime() || b.id.localeCompare(a.id))
    .slice(0, limit);

  const settings = await getSettings(db);
  const allIds = (await db.select({ id: p.id }).from(p).where(visible)).map((r) => r.id);
  const [[people], [facing], [validated], [solutionCount], [clanCount], [done], roomProblems, solved] = await Promise.all([
    db.select({ n: count() }).from(users),
    db.select({ n: count() }).from(c).innerJoin(p, eq(p.id, c.problemId)).where(visible),
    db.select({ n: count() }).from(p).where(and(visible, inArray(p.id, validatedProblemIds(db, settings)))),
    db.select({ n: count() }).from(s).where(isNull(s.hiddenAt)),
    db.select({ n: count() }).from(clans),
    db.select({ n: count() }).from(h).where(eq(h.status, "completed")),
    db.selectDistinct({ id: rooms.problemId }).from(rooms).where(isNotNull(rooms.problemId)),
    solvedProblemIds(db, allIds, settings),
  ]);
  const beingSolved = roomProblems.filter((r) => r.id && allIds.includes(r.id) && !solved.has(r.id)).length;

  return {
    counts: {
      people: Number(people.n),
      problems: allIds.length,
      facing: Number(facing.n),
      validated: Number(validated.n),
      beingSolved,
      solved: solved.size,
      solutions: Number(solutionCount.n),
      clans: Number(clanCount.n),
      paidJobsDone: Number(done.n),
    },
    events,
    /** When this snapshot was taken: the page starts its clock here, so times match on first render. */
    generatedAt: new Date(),
  };
}
