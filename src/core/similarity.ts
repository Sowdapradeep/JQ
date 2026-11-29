import { and, cosineDistance, desc, eq, ne, sql } from "drizzle-orm";
import { schema, type Db } from "./db";
import type { EmbeddingProvider } from "./embeddings";
import { isUuid, loadProblemViews, type ProblemView } from "./problems";
import { getSettings } from "./settings";

/**
 * Related Problems by meaning. Every Problem gets a vector when it is posted or edited; related
 * Problems are its nearest neighbours above the `related_min_score` setting, with the score shown.
 * The same vectors drive duplicate warnings while posting and the meaning half of search.
 */

const { problemEmbeddings: pe } = schema;

export type RelatedProblem = { problem: ProblemView; score: number };

/** What gets embedded: everything a person would use to recognise the same Problem. */
export function problemText(p: { title: string; description: string; whoExperiences: string; workaround?: string | null; tags: string[] }) {
  return [p.title, p.title, p.description, p.whoExperiences, p.workaround ?? "", p.tags.join(" ")].join("\n");
}

/** Embeds (or re-embeds) one Problem. Returns false if the Problem doesn't exist. */
export async function embedProblem(db: Db, provider: EmbeddingProvider, problemId: string): Promise<boolean> {
  const [problem] = await loadProblemViews(db, [problemId]);
  if (!problem) return false;
  const [embedding] = await provider.embed([problemText(problem)], "document");
  await db
    .insert(pe)
    .values({ problemId, model: provider.model, embedding })
    .onConflictDoUpdate({ target: pe.problemId, set: { model: provider.model, embedding, updatedAt: new Date() } });
  return true;
}

/**
 * Embeds Problems that have no vector yet, or one from another model (e.g. after switching
 * provider). Returns how many were embedded. Safe to run any time.
 */
export async function embedMissing(db: Db, provider: EmbeddingProvider, { batch = 32 } = {}): Promise<number> {
  const rows = await db
    .select({ id: schema.problems.id })
    .from(schema.problems)
    .leftJoin(pe, eq(pe.problemId, schema.problems.id))
    .where(sql`${pe.problemId} is null or ${pe.model} <> ${provider.model}`);
  for (let i = 0; i < rows.length; i += batch) {
    const views = await loadProblemViews(
      db,
      rows.slice(i, i + batch).map((r) => r.id),
    );
    const vectors = await provider.embed(views.map(problemText), "document");
    for (const [j, view] of views.entries()) {
      await db
        .insert(pe)
        .values({ problemId: view.id, model: provider.model, embedding: vectors[j] })
        .onConflictDoUpdate({ target: pe.problemId, set: { model: provider.model, embedding: vectors[j], updatedAt: new Date() } });
    }
  }
  return rows.length;
}

/** Nearest Problems to a vector, best first, at or above the minimum score (0–1). */
async function nearest(
  db: Db,
  model: string,
  vector: number[],
  { limit, minScore, excludeId }: { limit: number; minScore: number; excludeId?: string },
): Promise<RelatedProblem[]> {
  const score = sql<number>`1 - (${cosineDistance(pe.embedding, vector)})`;
  const rows = await db
    .select({ problemId: pe.problemId, score })
    .from(pe)
    .innerJoin(schema.problems, eq(schema.problems.id, pe.problemId))
    .where(and(eq(pe.model, model), excludeId ? ne(pe.problemId, excludeId) : undefined, sql`${score} >= ${minScore}`))
    .orderBy(desc(score), pe.problemId)
    .limit(limit);
  const views = await loadProblemViews(
    db,
    rows.map((r) => r.problemId),
  );
  const scores = new Map(rows.map((r) => [r.problemId, Number(r.score)]));
  return views.map((problem) => ({ problem, score: Math.round((scores.get(problem.id) ?? 0) * 100) / 100 }));
}

/** Problems related to this one, best match first, above the `related_min_score` setting. */
export async function relatedProblems(db: Db, problemId: string, { limit = 5 } = {}): Promise<RelatedProblem[]> {
  if (!isUuid(problemId)) return [];
  const [own] = await db.select({ model: pe.model, embedding: pe.embedding }).from(pe).where(eq(pe.problemId, problemId));
  if (!own) return [];
  const { related_min_score } = await getSettings(db);
  return nearest(db, own.model, own.embedding, { limit, minScore: related_min_score / 100, excludeId: problemId });
}

/**
 * Existing Problems similar to a Problem being written, so the author can join one instead of
 * posting a duplicate. Needs a few words before it says anything.
 */
export async function similarToDraft(
  db: Db,
  provider: EmbeddingProvider,
  draft: { title: string; description?: string },
  { limit = 3 } = {},
): Promise<RelatedProblem[]> {
  const text = `${draft.title ?? ""}\n${draft.description ?? ""}`.trim();
  if (text.replace(/\s+/g, " ").length < 8) return [];
  const [vector] = await provider.embed([`${draft.title}\n${draft.title}\n${draft.description ?? ""}`], "query");
  const { related_min_score } = await getSettings(db);
  return nearest(db, provider.model, vector, { limit, minScore: related_min_score / 100 });
}

/** Meaning scores (0–1) for a query against the given Problems, for search's blend. */
export async function meaningScores(db: Db, provider: EmbeddingProvider, query: string, { limit = 50 } = {}): Promise<Map<string, number>> {
  const [vector] = await provider.embed([query], "query");
  const score = sql<number>`1 - (${cosineDistance(pe.embedding, vector)})`;
  const rows = await db
    .select({ problemId: pe.problemId, score })
    .from(pe)
    .where(eq(pe.model, provider.model))
    .orderBy(desc(score))
    .limit(limit);
  return new Map(rows.map((r) => [r.problemId, Number(r.score)]));
}

