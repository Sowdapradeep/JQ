import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { schema, type Db } from "./db";
import { getSettings } from "./settings";
import { completedHunts } from "./treasure-hunt";

/**
 * Treasury: the public record of what a person or a Clan has achieved, always derived from the
 * data (never stored by hand), so it changes the moment stars change.
 *
 * - Starred Survivor wins (the main badge): Problems where one of their Solutions reached the
 *   Starred Survivor thresholds. These are the Problems they solved.
 * - Solutions proposed: Problems where they proposed a Solution that isn't starred (yet).
 * - Completed Treasure Hunt jobs.
 *
 * A person's record counts Solutions they wrote (also those proposed for a Clan); a Clan's
 * record counts Solutions proposed on its behalf.
 */

export type TreasuryProblem = { id: string; title: string };
export type Treasury = {
  starredWins: TreasuryProblem[];
  solutionsProposed: TreasuryProblem[];
  huntsCompleted: { id: string; title: string; reward: { amount: number; currency: string }; completedAt: Date | null }[];
};

const { solutions, solutionStars, problems } = schema;

export async function getTreasury(db: Db, owner: { userId: string } | { clanId: string }): Promise<Treasury> {
  const settings = await getSettings(db);
  const who = "userId" in owner ? eq(solutions.authorId, owner.userId) : eq(solutions.clanId, owner.clanId);
  const faced = sql<number>`count(${solutionStars.userId}) filter (where ${solutionStars.kind} = 'faced')`;
  const normal = sql<number>`count(${solutionStars.userId}) filter (where ${solutionStars.kind} = 'normal')`;
  const rows = await db
    .select({ problemId: solutions.problemId, faced, normal })
    .from(solutions)
    .leftJoin(solutionStars, eq(solutionStars.solutionId, solutions.id))
    .innerJoin(problems, eq(problems.id, solutions.problemId))
    .where(and(who, isNull(solutions.hiddenAt), isNull(problems.hiddenAt)))
    .groupBy(solutions.id, solutions.problemId);

  const starred = new Set<string>();
  const proposed = new Set<string>();
  for (const r of rows) {
    if (Number(r.faced) >= settings.starred_min_faced && Number(r.normal) >= settings.starred_min_normal) starred.add(r.problemId);
    else proposed.add(r.problemId);
  }
  for (const id of starred) proposed.delete(id); // a Problem counts once, as a win

  const ids = [...starred, ...proposed];
  const titles = ids.length ? await db.select({ id: problems.id, title: problems.title }).from(problems).where(inArray(problems.id, ids)) : [];
  const byId = new Map(titles.map((t) => [t.id, t]));
  const pick = (set: Set<string>) => [...set].flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));

  const hunts = await completedHunts(db, "userId" in owner ? { userId: owner.userId } : { clanId: owner.clanId });
  return {
    starredWins: pick(starred),
    solutionsProposed: pick(proposed),
    huntsCompleted: hunts.map((h) => ({ id: h.id, title: h.title, reward: { amount: h.rewardAmount, currency: h.rewardCurrency }, completedAt: h.completedAt })),
  };
}

