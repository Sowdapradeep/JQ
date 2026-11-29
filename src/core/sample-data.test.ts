import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { count, like, not } from "drizzle-orm";
import { createTestDb } from "./testing/test-db";
import { schema, type Db } from "./db";
import { wordEmbeddings } from "./embeddings";
import { createProblem, listValidatedProblems } from "./problems";
import { loadSampleData, removeSampleData, SAMPLE_AUTH_PREFIX } from "./sample-data";
import { SAMPLE_PROBLEMS } from "./sample-data/problems";
import { relatedProblems } from "./similarity";
import { ensureUser } from "./users";

let db: Db;
let close: () => Promise<void>;

beforeEach(async () => {
  ({ db, close } = await createTestDb());
});
afterEach(async () => {
  await close();
});

const problemCount = async () => (await db.select({ n: count() }).from(schema.problems))[0].n;

describe("sample data loader", () => {
  it("loads 50 to 100 Problems with embeddings, some Validated, and related Problems work", { timeout: 60_000 }, async () => {
    expect(SAMPLE_PROBLEMS.length).toBeGreaterThanOrEqual(50);
    expect(SAMPLE_PROBLEMS.length).toBeLessThanOrEqual(100);

    const result = await loadSampleData(db, wordEmbeddings);
    expect(result.problemsCreated).toBe(SAMPLE_PROBLEMS.length);
    expect(result.embedded).toBe(SAMPLE_PROBLEMS.length);
    expect(await problemCount()).toBe(SAMPLE_PROBLEMS.length);
    expect((await listValidatedProblems(db)).problems.length).toBeGreaterThan(0);

    const [{ id }] = await db.select({ id: schema.problems.id }).from(schema.problems).limit(1);
    expect(Array.isArray(await relatedProblems(db, id))).toBe(true);
  });

  it("can run twice without duplicates, and is removed in one step without touching real people", { timeout: 60_000 }, async () => {
    const real = await ensureUser(db, { authId: "test|real", name: "Real Person" });
    await createProblem(db, real.id, {
      title: "A real problem stays",
      description: "This one was posted by a real person and must survive removal.",
      whoExperiences: "Everyone",
      frequency: "daily",
      impact: "low",
      tags: ["real"],
    });

    await loadSampleData(db, wordEmbeddings);
    const again = await loadSampleData(db, wordEmbeddings);
    expect(again.problemsCreated).toBe(0);
    expect(await problemCount()).toBe(SAMPLE_PROBLEMS.length + 1);

    const removed = await removeSampleData(db);
    expect(removed.people).toBeGreaterThan(0);
    expect(await problemCount()).toBe(1);
    const [{ n }] = await db.select({ n: count() }).from(schema.users).where(not(like(schema.users.authId, `${SAMPLE_AUTH_PREFIX}%`)));
    expect(n).toBe(1);
  });
});
