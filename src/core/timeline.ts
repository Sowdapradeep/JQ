import { and, asc, eq, isNotNull, isNull, ne } from "drizzle-orm";
import { schema, type Db } from "./db";
import { isUuid } from "./ids";
import { getSettings } from "./settings";

/**
 * A Problem's story so far: when it was posted, when people started facing it, when it became
 * Validated, when Clans started work, when fixes were proposed, starred, and when it was Solved.
 *
 * Built only from facts already public on the Problem page (never Room contents). Validated and
 * Solved are worked out by replaying the Contributions and stars in time order against today's
 * thresholds, so the moment shown is the moment the rule was first met.
 */
export type TimelineKind = "posted" | "first_face" | "story" | "validated" | "room" | "solution" | "first_star" | "star_goal" | "stars" | "solved";
export type TimelineEntry = { kind: TimelineKind; at: Date; text: string };

export async function getProblemTimeline(db: Db, problemId: string): Promise<TimelineEntry[]> {
  if (!isUuid(problemId)) return [];
  const { problems: p, users, contributions: c, rooms, clans, solutions: s, solutionStars: st } = schema;
  const [problem] = await db
    .select({ at: p.createdAt, who: users.name, authorId: p.authorId })
    .from(p)
    .innerJoin(users, eq(users.id, p.authorId))
    .where(and(eq(p.id, problemId), isNull(p.hiddenAt)));
  if (!problem) return [];

  const [settings, faces, opened, sols, stars] = await Promise.all([
    getSettings(db),
    db
      .select({ at: c.createdAt, who: users.name, story: c.experience })
      .from(c)
      .innerJoin(users, eq(users.id, c.userId))
      .where(and(eq(c.problemId, problemId), ne(c.userId, problem.authorId)))
      .orderBy(asc(c.createdAt)),
    db
      .select({ at: rooms.createdAt, clan: clans.name })
      .from(rooms)
      .innerJoin(clans, eq(clans.id, rooms.clanId))
      .where(and(eq(rooms.problemId, problemId), isNotNull(rooms.problemId)))
      .orderBy(asc(rooms.createdAt)),
    db
      .select({ id: s.id, at: s.createdAt, who: users.name, clan: clans.name })
      .from(s)
      .innerJoin(users, eq(users.id, s.authorId))
      .leftJoin(clans, eq(clans.id, s.clanId))
      .where(and(eq(s.problemId, problemId), isNull(s.hiddenAt)))
      .orderBy(asc(s.createdAt)),
    db
      .select({ solutionId: st.solutionId, at: st.createdAt, kind: st.kind, who: users.name })
      .from(st)
      .innerJoin(s, eq(s.id, st.solutionId))
      .innerJoin(users, eq(users.id, st.userId))
      .where(and(eq(s.problemId, problemId), isNull(s.hiddenAt)))
      .orderBy(asc(st.createdAt)),
  ]);

  const out: TimelineEntry[] = [{ kind: "posted", at: problem.at, text: `${problem.who} posted it` }];

  let people = 0;
  let written = 0;
  let firstStoryShown = false;
  let validated = false;
  for (const f of faces) {
    people++;
    if (f.story) written++;
    if (people === 1) out.push({ kind: "first_face", at: f.at, text: `${f.who} was the first to say “I face this too”` });
    if (f.story && !firstStoryShown) {
      firstStoryShown = true;
      out.push({ kind: "story", at: f.at, text: `${f.who} shared the first story of what happened` });
    }
    if (!validated && people >= settings.validated_min_people && written >= settings.validated_min_written) {
      validated = true;
      out.push({ kind: "validated", at: f.at, text: `Validated: ${people} people face it, ${written} shared their story` });
    }
  }

  for (const r of opened) out.push({ kind: "room", at: r.at, text: `${r.clan} started working on it` });

  const names = new Map(sols.map((x, i) => [x.id, `fix #${i + 1}`]));
  for (const x of sols) {
    out.push({ kind: "solution", at: x.at, text: `${x.clan ? `${x.who} (${x.clan})` : x.who} proposed ${names.get(x.id)}` });
  }

  const tally = new Map<string, { faced: number; normal: number }>();
  let solved = false;
  for (const star of stars) {
    const t = tally.get(star.solutionId) ?? { faced: 0, normal: 0 };
    if (t.faced + t.normal === 0) {
      out.push({ kind: "first_star", at: star.at, text: `${star.who} said ${names.get(star.solutionId)} worked for them` });
    }
    t[star.kind]++;
    tally.set(star.solutionId, t);
    const name = names.get(star.solutionId);
    if (star.kind === "faced" && t.faced === settings.starred_min_faced) {
      out.push({ kind: "star_goal", at: star.at, text: `${t.faced === 1 ? "1 person who faces it" : `${t.faced} people who face it`} said ${name} worked` });
    }
    const total = t.faced + t.normal;
    if (total > 1 && total % 5 === 0) out.push({ kind: "stars", at: star.at, text: `${name} reached ${total} stars` });
    if (!solved && t.faced >= settings.starred_min_faced && t.normal >= settings.starred_min_normal) {
      solved = true;
      out.push({ kind: "solved", at: star.at, text: `Solved: ${name} worked for ${t.faced} who face it and ${t.normal} others` });
    }
  }

  // Oldest first; on the same instant keep the order above (posted → faced → validated → …).
  return out.map((e, i) => ({ e, i })).sort((a, b) => a.e.at.getTime() - b.e.at.getTime() || a.i - b.i).map(({ e }) => e);
}
