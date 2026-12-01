import { and, desc, eq, gt, inArray, isNull, sql, type SQL } from "drizzle-orm";
import { schema, type Db } from "./db";
import { areaCondition, loadProblemViews, type ProblemView } from "./problems";
import type { Area } from "./places";
import { getSettings, trendingWeights } from "./settings";

/**
 * Trending = what the community is active on right now.
 *
 *   score(problem) = Σ  weight[kind] × (1 − age / 7 days)   over activities younger than 7 days
 *
 * An activity from just now counts fully, one from 3.5 days ago counts half, one from 7 days ago
 * counts nothing. Weights come from settings (`trending_weight_<kind>`); a kind without a setting
 * weighs 1. Any feature joins Trending by calling recordActivity with its own kind.
 */

const { activities } = schema;

export const TRENDING_WINDOW_DAYS = 7;
/** Trending shows the hottest Problems only; scores move too fast for stable paging. */
export const TRENDING_SIZE = 50;
const DEFAULT_WEIGHT = 1;

export type Activity = { problemId: string; kind: string; actorId?: string | null; at?: Date };

export async function recordActivity(db: Db, { problemId, kind, actorId = null, at }: Activity): Promise<void> {
  await db.insert(activities).values({ problemId, kind, actorId, ...(at ? { createdAt: at } : {}) });
}

/** Removes an actor's activity of one kind on a Problem, e.g. when they undo "I face this too". */
export async function removeActivity(db: Db, { problemId, kind, actorId = null }: Omit<Activity, "at">): Promise<void> {
  await db
    .delete(activities)
    .where(
      and(
        eq(activities.problemId, problemId),
        eq(activities.kind, kind),
        actorId ? eq(activities.actorId, actorId) : isNull(activities.actorId),
      ),
    );
}

export async function listTrendingProblems(
  db: Db,
  { now, limit = TRENDING_SIZE, area }: { now?: Date; limit?: number; area?: Area } = {},
): Promise<ProblemView[]> {
  const settings = await getSettings(db);
  const windowMs = TRENDING_WINDOW_DAYS * 24 * 60 * 60 * 1000;

  // Activity rows are stamped by the database clock, so measure age with the same clock;
  // a caller-supplied `now` is for tests that need a frozen clock.
  const nowSql: SQL = now ? sql`${now.toISOString()}::timestamptz` : sql`now()`;
  const since = sql`${nowSql} - make_interval(days => ${TRENDING_WINDOW_DAYS})`;
  // {"contribution": 1, …} looked up by kind; a kind with no weight setting falls back to 1.
  const weight = sql`coalesce((${JSON.stringify(trendingWeights(settings))}::jsonb ->> ${activities.kind})::float, ${DEFAULT_WEIGHT}::float)`;
  const ageMs = sql`extract(epoch from (${nowSql} - ${activities.createdAt})) * 1000`;
  const score = sql<number>`sum(${weight} * (1 - ${ageMs} / ${windowMs}::float))`;

  const rows = await db
    .select({ problemId: activities.problemId, score })
    .from(activities)
    .where(
      and(
        gt(activities.createdAt, since),
        area && area.kind !== "anywhere"
          ? inArray(activities.problemId, db.select({ id: schema.problems.id }).from(schema.problems).where(areaCondition(area)))
          : undefined,
      ),
    )
    .groupBy(activities.problemId)
    .having(sql`${score} > 0`)
    .orderBy(desc(score), desc(sql`max(${activities.createdAt})`), desc(activities.problemId))
    .limit(limit);

  return loadProblemViews(
    db,
    rows.map((r) => r.problemId),
    settings,
  );
}
