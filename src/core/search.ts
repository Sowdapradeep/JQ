import { desc, ilike, or, sql } from "drizzle-orm";
import { schema, type Db } from "./db";
import type { EmbeddingProvider } from "./embeddings";
import { listClans, type ClanSummary, type Person } from "./clans";
import { loadProblemViews, type ProblemView } from "./problems";
import { getSettings } from "./settings";
import { meaningScores } from "./similarity";

/**
 * One search box over Problems, Clans and people.
 *
 * Problems blend two signals: exact words (Postgres full-text over title, description, who and
 * tags, with a bonus when the title itself matches) and meaning (embedding similarity). A Problem
 * found only by meaning still shows up, so "bus late" finds "transport delays" with a real provider.
 *
 *   score = 0.55 × meaning + 0.45 × words        (each 0–1)
 */

export const SEARCH_LIMITS = { query: { min: 2, max: 200 }, problems: 20, clans: 8, people: 8 } as const;

export type ProblemHit = { problem: ProblemView; score: number; matchedWords: boolean };
export type SearchResults = { query: string; problems: ProblemHit[]; clans: ClanSummary[]; people: Person[] };

const MEANING_WEIGHT = 0.55;
const WORDS_WEIGHT = 0.45;

/** `%`, `_` and `\` are wildcards in LIKE; escape them so they match themselves. */
const likePattern = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

export async function search(db: Db, provider: EmbeddingProvider, rawQuery: string): Promise<SearchResults> {
  const query = (rawQuery ?? "").trim().replace(/\s+/g, " ").slice(0, SEARCH_LIMITS.query.max);
  if (query.length < SEARCH_LIMITS.query.min) return { query, problems: [], clans: [], people: [] };
  const [problems, clans, people] = await Promise.all([searchProblems(db, provider, query), searchClans(db, query), searchPeople(db, query)]);
  return { query, problems, clans, people };
}

async function searchProblems(db: Db, provider: EmbeddingProvider, query: string): Promise<ProblemHit[]> {
  const p = schema.problems;
  const document = sql`to_tsvector('simple', ${p.title} || ' ' || ${p.description} || ' ' || ${p.whoExperiences} || ' ' || coalesce((
    select string_agg(${schema.tags.name}, ' ') from ${schema.problemTags}
    join ${schema.tags} on ${schema.tags.id} = ${schema.problemTags.tagId}
    where ${schema.problemTags.problemId} = ${p.id}), ''))`;
  // Any of the words may match ("water tanker" also finds "borewell water"); more matching words rank higher.
  const words = (query.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).slice(0, 12);
  const tsQuery = sql`to_tsquery('simple', ${words.join(" | ")})`;
  const rank = sql<number>`ts_rank_cd(${document}, ${tsQuery})`;
  const titleHit = sql<boolean>`${p.title} ilike ${likePattern(query)}`;

  const [wordRows, meaning, { related_min_score }] = await Promise.all([
    db
      .select({ id: p.id, rank, titleHit })
      .from(p)
      .where(or(sql`${document} @@ ${tsQuery}`, ilike(p.title, likePattern(query))))
      .orderBy(desc(rank))
      .limit(50),
    meaningScores(db, provider, query),
    getSettings(db),
  ]);

  const wordScores = new Map<string, number>();
  for (const r of wordRows) {
    // ts_rank_cd is unbounded; squash it to 0–1, and a title match counts as a full hit.
    const r01 = Number(r.rank) / (Number(r.rank) + 0.1);
    wordScores.set(r.id, r.titleHit ? 1 : Math.max(0.4, r01));
  }

  const minMeaning = related_min_score / 100;
  const candidates = new Set([...wordScores.keys(), ...[...meaning].filter(([, s]) => s >= minMeaning).map(([id]) => id)]);
  const scored = [...candidates]
    .map((id) => ({ id, score: MEANING_WEIGHT * (meaning.get(id) ?? 0) + WORDS_WEIGHT * (wordScores.get(id) ?? 0), matchedWords: wordScores.has(id) }))
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, SEARCH_LIMITS.problems);

  const views = await loadProblemViews(
    db,
    scored.map((s) => s.id),
  );
  const byId = new Map(views.map((v) => [v.id, v]));
  return scored.flatMap((s) => {
    const problem = byId.get(s.id);
    return problem ? [{ problem, score: Math.round(s.score * 100) / 100, matchedWords: s.matchedWords }] : [];
  });
}

async function searchClans(db: Db, query: string): Promise<ClanSummary[]> {
  const q = query.toLowerCase();
  const terms = q.split(" ");
  return (await listClans(db, { query }))
    .map((c) => {
      const name = c.name.toLowerCase();
      const text = `${name} ${c.description.toLowerCase()}`;
      const score = (name.includes(q) ? 3 : 0) + terms.filter((t) => text.includes(t)).length;
      return { c, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.c.name.localeCompare(b.c.name))
    .slice(0, SEARCH_LIMITS.clans)
    .map((x) => x.c);
}

async function searchPeople(db: Db, query: string): Promise<Person[]> {
  const u = schema.users;
  const rows = await db
    .select({ id: u.id, name: u.name, avatarUrl: u.avatarUrl })
    .from(u)
    .where(or(...query.split(" ").map((t) => ilike(u.name, likePattern(t)))))
    .orderBy(sql`${u.name} ilike ${likePattern(query)} desc`, u.name)
    .limit(SEARCH_LIMITS.people);
  return rows;
}
