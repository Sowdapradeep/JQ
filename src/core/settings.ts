import { sql } from "drizzle-orm";
import { schema, type Db } from "./db";

/**
 * Every admin-tunable value with its default. The database row wins when present; migrations
 * seed the rows, so these defaults only cover a missing row. To change a live default, change the
 * value through updateSetting (or a migration), not just here.
 */
export const SETTING_DEFAULTS = {
  validated_min_people: 10,
  validated_min_written: 3,
  trending_weight_contribution: 1,
  trending_weight_room_opened: 2,
  trending_weight_solution: 2,
  /** A Solution's author becomes a Starred Survivor with this many stars from people who face the Problem… */
  starred_min_faced: 3,
  /** …and this many from everyone else. */
  starred_min_normal: 15,
  /** Related Problems and duplicate warnings show matches at or above this similarity, in percent. */
  related_min_score: 18,
} as const;

/** Trending weights are open-ended: any `trending_weight_<kind>` is allowed, so new activity kinds need no code change here. */
export const TRENDING_WEIGHT_PREFIX = "trending_weight_";

export type SettingKey = keyof typeof SETTING_DEFAULTS;
/** The fixed keys always exist; a weight for a kind exists only if a row or default does, so read weights via trendingWeights(). */
export type Settings = Record<SettingKey, number> & Partial<Record<`${typeof TRENDING_WEIGHT_PREFIX}${string}`, number>>;

/** Activity kinds are short snake_case words ("contribution", "room_opened"), the same shape recordActivity uses. */
const KIND = /^[a-z][a-z0-9_]{0,29}$/;
const isWeightKey = (key: string) => key.startsWith(TRENDING_WEIGHT_PREFIX) && KIND.test(key.slice(TRENDING_WEIGHT_PREFIX.length));
const isSettingKey = (key: string): key is SettingKey => Object.hasOwn(SETTING_DEFAULTS, key) || isWeightKey(key);
/** Thresholds need at least 1; a weight may be 0 to switch a kind of activity off. */
const minFor = (key: string) => (isWeightKey(key) ? 0 : 1);
/** Percent settings can't go above 100. */
const maxFor = (key: string) => (key === "related_min_score" ? 100 : Number.MAX_SAFE_INTEGER);
const isValidValue = (key: string, value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= minFor(key) && (value as number) <= maxFor(key);

/** Current settings: stored values over code defaults. A broken stored value falls back to the default. */
export async function getSettings(db: Db): Promise<Settings> {
  const rows = await db.select().from(schema.settings);
  const result: Settings = { ...SETTING_DEFAULTS };
  for (const { key, value } of rows) {
    if (isSettingKey(key) && isValidValue(key, value)) result[key] = value;
  }
  return result;
}

/** The Trending weight of each activity kind that has a setting, e.g. { contribution: 1 }. */
export function trendingWeights(settings: Settings): Record<string, number> {
  const weights: Record<string, number> = {};
  for (const [key, value] of Object.entries(settings)) {
    if (isWeightKey(key) && value !== undefined) weights[key.slice(TRENDING_WEIGHT_PREFIX.length)] = value;
  }
  return weights;
}

export type UpdateSettingResult = { ok: true } | { ok: false; error: string };

/** Changes one setting. Admin-only access is checked by the caller (ticket 27). */
export async function updateSetting(db: Db, key: string, value: unknown): Promise<UpdateSettingResult> {
  if (!isSettingKey(key)) return { ok: false, error: "Unknown setting." };
  if (!isValidValue(key, value))
    return { ok: false, error: maxFor(key) < Number.MAX_SAFE_INTEGER ? `Use a whole number from ${minFor(key)} to ${maxFor(key)}.` : `Use a whole number of at least ${minFor(key)}.` };
  await db
    .insert(schema.settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value, updatedAt: sql`now()` } });
  return { ok: true };
}
