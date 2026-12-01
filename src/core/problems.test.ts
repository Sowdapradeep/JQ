import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { ensureUser, type User } from "./users";
import {
  createProblem,
  deleteProblem,
  getProblem,
  listLatestProblems,
  updateProblem,
  type ProblemInput,
} from "./problems";

let db: Db;
let close: () => Promise<void>;
let priya: User;

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  priya = await ensureUser(db, { authId: "test|priya", name: "Priya" });
});
afterEach(async () => {
  await close();
});

const validInput = (overrides: Partial<ProblemInput> = {}): ProblemInput => ({
  title: "Bus timings are never updated",
  description: "The college bus app shows old timings, so students miss the bus every week.",
  whoExperiences: "College students who take the bus",
  workaround: "Asking friends on WhatsApp",
  frequency: "weekly",
  impact: "high",
  tags: ["transport", "students"],
  ...overrides,
});

describe("posting a Problem", () => {
  it("can be viewed by anyone with its author's name and tags", async () => {
    const result = await createProblem(db, priya.id, validInput());
    if (!result.ok) throw new Error("expected success");

    const problem = await getProblem(db, result.problem.id);
    expect(problem).toMatchObject({
      title: "Bus timings are never updated",
      whoExperiences: "College students who take the bus",
      workaround: "Asking friends on WhatsApp",
      frequency: "weekly",
      impact: "high",
      author: { id: priya.id, name: "Priya" },
    });
    expect(problem?.tags.sort()).toEqual(["students", "transport"]);
  });

  it("is refused with every problem listed when required fields are missing or too short", async () => {
    const result = await createProblem(
      db,
      priya.id,
      validInput({ title: "Bus", description: "too short", whoExperiences: "  ", tags: [] }),
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual(["description", "tags", "title", "whoExperiences"]);
    expect(await listLatestProblems(db)).toMatchObject({ problems: [] });
  });

  it("is refused with more than 5 tags or an unknown frequency or impact", async () => {
    const result = await createProblem(
      db,
      priya.id,
      validInput({
        tags: ["a1", "b2", "c3", "d4", "e5", "f6"],
        frequency: "hourly" as never,
        impact: "huge" as never,
      }),
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual(["frequency", "impact", "tags"]);
  });

  it("treats tags with different spelling or case as one tag", async () => {
    const result = await createProblem(db, priya.id, validInput({ tags: [" Public Transport ", "public-transport", "AI"] }));
    if (!result.ok) throw new Error("expected success");

    expect(result.problem.tags.sort()).toEqual(["ai", "public-transport"]);
  });

  it("keeps tags written in Indian scripts intact, including vowel signs", async () => {
    const result = await createProblem(db, priya.id, validInput({ tags: ["தமிழ்", "परिवहन"] }));
    if (!result.ok) throw new Error("expected success");

    expect(result.problem.tags.sort()).toEqual(["தமிழ்", "परिवहन"].sort());
  });

  it("saves an empty workaround as none", async () => {
    const result = await createProblem(db, priya.id, validInput({ workaround: "   " }));
    if (!result.ok) throw new Error("expected success");

    expect(result.problem.workaround).toBeNull();
  });
});


/** Posts one after another, a few ms apart, so each gets its own timestamp (as real posts do). */
async function postInOrder(titles: string[]) {
  for (const title of titles) {
    const r = await createProblem(db, priya.id, validInput({ title }));
    if (!r.ok) throw new Error("expected success");
    await new Promise((resolve) => setTimeout(resolve, 3));
  }
}

describe("the Latest feed", () => {
  it("lists Problems newest first, page by page, without repeats or gaps", async () => {
    await postInOrder(["First problem", "Second problem", "Third problem", "Fourth problem", "Fifth problem"]);

    const page1 = await listLatestProblems(db, { limit: 2 });
    const page2 = await listLatestProblems(db, { limit: 2, cursor: page1.nextCursor! });
    const page3 = await listLatestProblems(db, { limit: 2, cursor: page2.nextCursor! });

    expect(page1.problems.map((p) => p.title)).toEqual(["Fifth problem", "Fourth problem"]);
    expect(page2.problems.map((p) => p.title)).toEqual(["Third problem", "Second problem"]);
    expect(page3.problems.map((p) => p.title)).toEqual(["First problem"]);
    expect(page3.nextCursor).toBeNull();
  });

  it("does not repeat items when a new Problem is posted while someone is paging", async () => {
    await postInOrder(["Older problem", "Newer problem"]);
    const page1 = await listLatestProblems(db, { limit: 1 });
    await createProblem(db, priya.id, validInput({ title: "Brand new problem" }));

    const page2 = await listLatestProblems(db, { limit: 1, cursor: page1.nextCursor! });

    expect(page1.problems.map((p) => p.title)).toEqual(["Newer problem"]);
    expect(page2.problems.map((p) => p.title)).toEqual(["Older problem"]);
  });

  it("ignores a broken cursor and starts from the newest", async () => {
    await createProblem(db, priya.id, validInput({ title: "Only problem" }));

    const page = await listLatestProblems(db, { limit: 5, cursor: "not-a-real-cursor" });

    expect(page.problems.map((p) => p.title)).toEqual(["Only problem"]);
  });
});

describe("editing and deleting a Problem", () => {
  let problemId: string;
  let arun: User;

  beforeEach(async () => {
    arun = await ensureUser(db, { authId: "test|arun", name: "Arun" });
    const r = await createProblem(db, priya.id, validInput());
    if (!r.ok) throw new Error("expected success");
    problemId = r.problem.id;
  });

  it("lets the author change the fields and tags", async () => {
    const result = await updateProblem(db, priya.id, problemId, validInput({ title: "Bus app timings are wrong", tags: ["apps"] }));

    expect(result.ok).toBe(true);
    expect(await getProblem(db, problemId)).toMatchObject({ title: "Bus app timings are wrong", tags: ["apps"] });
  });

  it("refuses an edit with invalid fields and keeps the original", async () => {
    const result = await updateProblem(db, priya.id, problemId, validInput({ title: "" }));

    expect(result).toMatchObject({ ok: false, errors: { title: expect.any(String) } });
    expect(await getProblem(db, problemId)).toMatchObject({ title: "Bus timings are never updated" });
  });

  it("refuses an edit by someone else as if the Problem did not exist", async () => {
    const result = await updateProblem(db, arun.id, problemId, validInput({ title: "Hijacked title" }));

    expect(result).toEqual({ ok: false, reason: "not_found" });
    expect(await getProblem(db, problemId)).toMatchObject({ title: "Bus timings are never updated" });
  });

  it("lets the author delete it, removing it from the feed", async () => {
    expect(await deleteProblem(db, priya.id, problemId)).toBe(true);

    expect(await getProblem(db, problemId)).toBeNull();
    expect((await listLatestProblems(db)).problems).toEqual([]);
  });

  it("refuses a delete by someone else", async () => {
    expect(await deleteProblem(db, arun.id, problemId)).toBe(false);

    expect(await getProblem(db, problemId)).not.toBeNull();
  });
});

describe("posting limit (flood protection)", () => {
  it("allows 10 new Problems an hour per person, refuses the 11th with a clear message, and doesn't affect others", async () => {
    for (let i = 0; i < 10; i++) expect((await createProblem(db, priya.id, validInput({ title: `Problem number ${i + 1}` }))).ok).toBe(true);
    const refused = await createProblem(db, priya.id, validInput({ title: "Problem number 11" }));
    expect(refused).toEqual({ ok: false, errors: { form: "You can post up to 10 problems an hour. Please try again a little later." } });
    const arun = await ensureUser(db, { authId: "test|arun-limit", name: "Arun" });
    expect((await createProblem(db, arun.id, validInput({ title: "Someone else's problem" }))).ok).toBe(true);
  });

  it("pressing Post again (slow network) returns the same problem instead of a copy, even when sent together", async () => {
    const first = await createProblem(db, priya.id, validInput({ title: "Delivery app logs me out mid-order" }));
    const [again, together] = await Promise.all([
      createProblem(db, priya.id, validInput({ title: "delivery app logs me out mid-order" })),
      createProblem(db, priya.id, validInput({ title: "Delivery app logs me out mid-order" })),
    ]);
    if (!first.ok || !again.ok || !together.ok) throw new Error("expected ok");
    expect(again.problem.id).toBe(first.problem.id);
    expect(together.problem.id).toBe(first.problem.id);
    expect((await listLatestProblems(db)).problems.filter((p) => p.title.toLowerCase() === "delivery app logs me out mid-order")).toHaveLength(1);
  });
});
