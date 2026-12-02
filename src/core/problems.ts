import { and, count, desc, eq, gt, inArray, isNull, lt, or, sql, type SQL } from "drizzle-orm";
import { schema, type Db } from "./db";
import { FREQUENCIES, IMPACTS, LIMITS, POSTING_LIMIT, type Frequency, type Impact } from "./problem-rules";
import { getSettings, type Settings } from "./settings";
import { facingCounts, validatedProblemIds } from "./validation";
import { isUuid } from "./ids";
import { checkLocation, toLocation, type Area, type ProblemLocation } from "./places";
import { isSuspended, SUSPENDED_MESSAGE } from "./users";
import { solvedProblemIds } from "./solutions";

/** What the posting form sends. */
export type ProblemInput = {
  title: string;
  description: string;
  whoExperiences: string;
  workaround?: string | null;
  frequency: Frequency;
  impact: Impact;
  tags: string[];
  /** Where it happens. Missing means everywhere. */
  reach?: string | null;
  /** ISO country code, for reach "country". */
  country?: string | null;
  /** Place id, for reach "place". */
  place?: string | null;
};

export type ProblemView = {
  id: string;
  title: string;
  description: string;
  whoExperiences: string;
  workaround: string | null;
  frequency: Frequency;
  impact: Impact;
  tags: string[];
  location: ProblemLocation;
  author: { id: string; name: string; username?: string | null; avatarUrl: string | null };
  /** People (not the author) who clicked "I face this too". */
  facingCount: number;
  /** Worked out from Contributions and the current thresholds; never stored. */
  validated: boolean;
  /** Derived: solved once a Solution reaches Starred Survivor, else being_solved once a Clan opened a Room for it. */
  status: ProblemStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type ProblemStatus = "open" | "being_solved" | "solved";

export type CreateResult = { ok: true; problem: ProblemView } | { ok: false; errors: Record<string, string> };

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

/**
 * " Public Transport " -> "public-transport". Letters in any language, their combining marks
 * (vowel signs in Tamil, Hindi, …) and digits are kept.
 */
export function normaliseTag(raw: string): string {
  return raw
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^\p{L}\p{M}\p{N}-]/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

type CleanInput = Omit<ProblemInput, "workaround" | "reach" | "country" | "place"> & {
  workaround: string | null;
  location: { reach: ProblemLocation["reach"]; country: string | null; place: string | null };
};

/** Trims and normalises the input and collects every error, so the form can show them all at once. */
function validate(input: ProblemInput): { ok: true; value: CleanInput } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const title = text(input.title);
  const description = text(input.description);
  const whoExperiences = text(input.whoExperiences);
  const workaround = text(input.workaround) || null;

  const lengthError = (value: string, { min, max }: { min: number; max: number }, label: string) =>
    value.length < min
      ? `${label} needs at least ${min} characters.`
      : value.length > max
        ? `${label} can be at most ${max} characters.`
        : null;

  const titleErr = lengthError(title, LIMITS.title, "Title");
  if (titleErr) errors.title = titleErr;
  const descErr = lengthError(description, LIMITS.description, "Description");
  if (descErr) errors.description = descErr;
  const whoErr = lengthError(whoExperiences, LIMITS.whoExperiences, "Who experiences it");
  if (whoErr) errors.whoExperiences = whoErr;
  if (workaround && workaround.length > LIMITS.workaround.max)
    errors.workaround = `Workaround can be at most ${LIMITS.workaround.max} characters.`;
  if (!FREQUENCIES.includes(input.frequency)) errors.frequency = "Choose how often it happens.";
  if (!IMPACTS.includes(input.impact)) errors.impact = "Choose how big the impact is.";

  const tags = [...new Set((Array.isArray(input.tags) ? input.tags : []).map(normaliseTag).filter(Boolean))];
  if (tags.length < LIMITS.tags.min) errors.tags = "Add at least one tag.";
  else if (tags.length > LIMITS.tags.max) errors.tags = `Use at most ${LIMITS.tags.max} tags.`;
  else if (tags.some((t) => t.length < LIMITS.tag.min || t.length > LIMITS.tag.max))
    errors.tags = `Each tag needs ${LIMITS.tag.min}–${LIMITS.tag.max} characters.`;

  const location = checkLocation(input);
  if (!location.ok) errors.location = location.error;

  if (Object.keys(errors).length || !location.ok) return { ok: false, errors };
  return {
    ok: true,
    value: { title, description, whoExperiences, workaround, frequency: input.frequency, impact: input.impact, tags, location: location.value },
  };
}

/** The id of this person's problem with the same title from the last 10 minutes, if any. */
async function recentSamePost(db: Db | Tx, authorId: string, title: string): Promise<string | null> {
  const [row] = await db
    .select({ id: schema.problems.id })
    .from(schema.problems)
    .where(
      and(
        eq(schema.problems.authorId, authorId),
        sql`lower(${schema.problems.title}) = lower(${title})`,
        gt(schema.problems.createdAt, sql`now() - interval '10 minutes'`),
      ),
    )
    .limit(1);
  return row?.id ?? null;
}

async function postedInLastHour(db: Db, authorId: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(schema.problems)
    .where(and(eq(schema.problems.authorId, authorId), gt(schema.problems.createdAt, sql`now() - interval '1 hour'`)));
  return Number(row?.n ?? 0);
}

/** Find or create each tag name; returns their ids. */
async function upsertTags(tx: Tx, names: string[]): Promise<string[]> {
  if (names.length === 0) return [];
  await tx
    .insert(schema.tags)
    .values(names.map((name) => ({ name })))
    .onConflictDoNothing();
  const rows = await tx.select({ id: schema.tags.id }).from(schema.tags).where(inArray(schema.tags.name, names));
  return rows.map((r) => r.id);
}

export async function createProblem(db: Db, authorId: string, raw: ProblemInput): Promise<CreateResult> {
  if (await isSuspended(db, authorId)) return { ok: false, errors: { form: SUSPENDED_MESSAGE } };
  const checked = validate(raw);
  if (!checked.ok) return checked;
  const input = checked.value;
  // Pressing Post again on a slow connection must not create a second copy (Day 5-6: Diya, Imran).
  const again = await recentSamePost(db, authorId, input.title);
  if (again) return { ok: true, problem: (await getProblem(db, again))! };
  if (await postedInLastHour(db, authorId) >= POSTING_LIMIT.perHour)
    return { ok: false, errors: { form: `You can post up to ${POSTING_LIMIT.perHour} problems an hour. Please try again a little later.` } };
  const id = await db.transaction(async (tx) => {
    // One post at a time per person, so two quick presses cannot both pass the check above.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${authorId}))`);
    const dup = await recentSamePost(tx, authorId, input.title);
    if (dup) return dup;
    const [row] = await tx
      .insert(schema.problems)
      .values({
        authorId,
        title: input.title,
        description: input.description,
        whoExperiences: input.whoExperiences,
        workaround: input.workaround,
        frequency: input.frequency,
        impact: input.impact,
        ...input.location,
      })
      .returning({ id: schema.problems.id });
    const tagIds = await upsertTags(tx, input.tags);
    if (tagIds.length) {
      await tx.insert(schema.problemTags).values(tagIds.map((tagId) => ({ problemId: row.id, tagId })));
    }
    return row.id;
  });
  return { ok: true, problem: (await getProblem(db, id))! };
}

/**
 * Loads full views for many Problems with a few independent queries sent together, keeping the
 * given order. Pass `settings` when the caller already read them, so one request uses one set.
 */
export async function loadProblemViews(db: Db, ids: string[], settings?: Settings): Promise<ProblemView[]> {
  if (ids.length === 0) return [];
  const thresholds = settings ?? (await getSettings(db));
  const [rows, tagRows, counts, roomRows, solved] = await Promise.all([
    db
      .select({ problem: schema.problems, author: schema.users })
      .from(schema.problems)
      .innerJoin(schema.users, eq(schema.users.id, schema.problems.authorId))
      .where(and(inArray(schema.problems.id, ids), isNull(schema.problems.hiddenAt))), // hidden Problems vanish everywhere
    db
      .select({ problemId: schema.problemTags.problemId, name: schema.tags.name })
      .from(schema.problemTags)
      .innerJoin(schema.tags, eq(schema.tags.id, schema.problemTags.tagId))
      .where(inArray(schema.problemTags.problemId, ids)),
    facingCounts(db, ids, thresholds),
    db
      .selectDistinct({ problemId: schema.rooms.problemId })
      .from(schema.rooms)
      .where(inArray(schema.rooms.problemId, ids)),
    solvedProblemIds(db, ids, thresholds),
  ]);
  const beingSolved = new Set(roomRows.map((r) => r.problemId));

  const tagsByProblem = new Map<string, string[]>();
  for (const t of tagRows) {
    const list = tagsByProblem.get(t.problemId);
    if (list) list.push(t.name);
    else tagsByProblem.set(t.problemId, [t.name]);
  }
  const byId = new Map(rows.map((r) => [r.problem.id, r]));

  return ids.flatMap((id) => {
    const row = byId.get(id);
    if (!row) return [];
    const { problem, author } = row;
    const facing = counts.get(id) ?? { people: 0, validated: false };
    return [
      {
        id: problem.id,
        title: problem.title,
        description: problem.description,
        whoExperiences: problem.whoExperiences,
        workaround: problem.workaround,
        frequency: problem.frequency,
        impact: problem.impact,
        tags: (tagsByProblem.get(id) ?? []).sort(),
        location: toLocation(problem.reach, problem.country, problem.place),
        author: { id: author.id, name: author.name, username: author.username, avatarUrl: author.avatarUrl },
        facingCount: facing.people,
        validated: facing.validated,
        status: solved.has(id) ? "solved" : beingSolved.has(id) ? "being_solved" : "open",
        createdAt: problem.createdAt,
        updatedAt: problem.updatedAt,
      },
    ];
  });
}

export { isUuid };

/** Pass `settings` when the page already read them, so the badge and anything else on it use one set. */
export async function getProblem(db: Db, id: string, settings?: Settings): Promise<ProblemView | null> {
  if (!isUuid(id)) return null;
  const [view] = await loadProblemViews(db, [id], settings);
  return view ?? null;
}

// ---- Latest feed: keyset (cursor) pagination ----------------------------------------------
// Order is (created_at DESC, id DESC). A cursor is the (created_at, id) of the last item shown;
// the next page asks for rows strictly "older" than it, so new posts never shift the pages.

type Cursor = { createdAt: Date; id: string };

function encodeCursor(c: Cursor): string {
  return Buffer.from(JSON.stringify([c.createdAt.toISOString(), c.id])).toString("base64url");
}

function decodeCursor(raw: string | null | undefined): Cursor | null {
  if (!raw) return null;
  try {
    const [iso, id] = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    const createdAt = new Date(iso);
    if (typeof id !== "string" || !isUuid(id) || Number.isNaN(createdAt.getTime())) return null;
    return { createdAt, id };
  } catch {
    return null;
  }
}

export const FEED_PAGE_SIZE = 20;

export type FeedPage = { problems: ProblemView[]; nextCursor: string | null };
type PageOptions = { limit?: number; cursor?: string | null; area?: Area };

/** Problems that affect people in an area (see Area in places.ts); undefined means anywhere. */
export function areaCondition(area: Area | undefined): SQL | undefined {
  const p = schema.problems;
  if (!area || area.kind === "anywhere") return undefined;
  if (area.kind === "country") return eq(p.country, area.country.code);
  return or(eq(p.place, area.place.id), and(eq(p.reach, "country"), eq(p.country, area.country.code)));
}

/** Problems newest first, one page at a time. A missing or broken cursor starts from the newest. */
export async function listLatestProblems(db: Db, options: PageOptions = {}): Promise<FeedPage> {
  return newestFirst(db, options);
}

/**
 * Validated Problems only, newest first, one page at a time. Returns the thresholds it used, so
 * the page can explain the rule with the same numbers that picked the list.
 */
export async function listValidatedProblems(
  db: Db,
  options: PageOptions = {},
): Promise<FeedPage & { settings: Settings }> {
  const settings = await getSettings(db);
  const page = await newestFirst(db, options, settings, inArray(schema.problems.id, validatedProblemIds(db, settings)));
  return { ...page, settings };
}

async function newestFirst(
  db: Db,
  { limit = FEED_PAGE_SIZE, cursor, area }: PageOptions,
  settings?: Settings,
  filter?: SQL,
): Promise<FeedPage> {
  const after = decodeCursor(cursor);
  const p = schema.problems;
  const rows = await db
    .select({ id: p.id, createdAt: p.createdAt })
    .from(p)
    .where(
      and(
        filter,
        areaCondition(area),
        after ? or(lt(p.createdAt, after.createdAt), and(eq(p.createdAt, after.createdAt), lt(p.id, after.id))) : undefined,
      ),
    )
    .orderBy(desc(p.createdAt), desc(p.id))
    .limit(limit + 1); // one extra row tells us whether another page exists

  const page = rows.slice(0, limit);
  const last = page.at(-1);
  return {
    problems: await loadProblemViews(
      db,
      page.map((r) => r.id),
      settings,
    ),
    nextCursor: rows.length > limit && last ? encodeCursor(last) : null,
  };
}

// ---- Editing and deleting: author only --------------------------------------------------
// Both match on (id AND author). Someone else's Problem gets the same answer as a missing one,
// so nobody can probe which Problems exist.

export type UpdateResult = CreateResult | { ok: false; reason: "not_found" };

export async function updateProblem(db: Db, userId: string, problemId: string, raw: ProblemInput): Promise<UpdateResult> {
  if (!isUuid(problemId)) return { ok: false, reason: "not_found" };
  const checked = validate(raw);
  if (!checked.ok) return checked;
  const input = checked.value;

  const updated = await db.transaction(async (tx) => {
    const rows = await tx
      .update(schema.problems)
      .set({
        title: input.title,
        description: input.description,
        whoExperiences: input.whoExperiences,
        workaround: input.workaround,
        frequency: input.frequency,
        impact: input.impact,
        ...input.location,
        updatedAt: new Date(),
      })
      .where(and(eq(schema.problems.id, problemId), eq(schema.problems.authorId, userId)))
      .returning({ id: schema.problems.id });
    if (rows.length === 0) return false;

    await tx.delete(schema.problemTags).where(eq(schema.problemTags.problemId, problemId));
    const tagIds = await upsertTags(tx, input.tags);
    if (tagIds.length) await tx.insert(schema.problemTags).values(tagIds.map((tagId) => ({ problemId, tagId })));
    return true;
  });

  if (!updated) return { ok: false, reason: "not_found" };
  return { ok: true, problem: (await getProblem(db, problemId))! };
}

/** Returns true if the author's Problem was deleted; false if it doesn't exist or isn't theirs. */
export async function deleteProblem(db: Db, userId: string, problemId: string): Promise<boolean> {
  if (!isUuid(problemId)) return false;
  const rows = await db
    .delete(schema.problems)
    .where(and(eq(schema.problems.id, problemId), eq(schema.problems.authorId, userId)))
    .returning({ id: schema.problems.id });
  return rows.length > 0;
}
