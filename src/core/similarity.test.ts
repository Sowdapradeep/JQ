import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { conceptEmbeddings, wordEmbeddings } from "./embeddings";
import { createProblem, updateProblem, type ProblemInput } from "./problems";
import { updateSetting } from "./settings";
import { embedMissing, embedProblem, relatedProblems, similarToDraft } from "./similarity";
import { search } from "./search";
import { createClan } from "./clans";
import { ensureUser, type User } from "./users";

let db: Db;
let close: () => Promise<void>;
let priya: User;

// Test stand-in for a real embedding model: words of one concept land in the same dimension.
const meaning = conceptEmbeddings({
  transport: ["bus", "buses", "train", "commute", "transport", "route"],
  late: ["late", "delay", "delayed", "wait", "waiting", "timing"],
  water: ["water", "tanker", "tap", "drinking"],
  power: ["power", "electricity", "voltage", "outage"],
});

const base = { whoExperiences: "Residents", frequency: "weekly", impact: "high" } satisfies Partial<ProblemInput>;
async function post(title: string, description: string, tags = ["local"]) {
  const r = await createProblem(db, priya.id, { ...base, title, description, tags } as ProblemInput);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  await embedProblem(db, meaning, r.problem.id);
  return r.problem.id;
}

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  priya = await ensureUser(db, { authId: "test|priya", name: "Priya" });
});
afterEach(async () => {
  await close();
});

describe("related Problems", () => {
  it("lists Problems with similar meaning, best match first, with a score, never itself", async () => {
    const bus = await post("Buses are always late", "The morning bus arrives late so students wait.");
    const train = await post("Trains delayed every day", "Our commute train is delayed and we keep waiting.");
    const route = await post("No bus route to the market", "There is no transport route for vendors.");
    await post("Drinking water tanker never comes", "The water tanker skips our street.");

    const related = await relatedProblems(db, bus);
    expect(related.map((r) => r.problem.id)).toEqual([train, route]); // transport+late beats transport only
    expect(related[0].score).toBeGreaterThan(related[1].score);
    expect(related[0].score).toBeLessThanOrEqual(1);
    expect(related.some((r) => r.problem.id === bus)).toBe(false);
  });

  it("drops matches under the minimum score setting", async () => {
    const bus = await post("Buses are always late", "The morning bus arrives late so students wait.");
    const route = await post("No bus route to the market", "There is no transport route for vendors.");
    expect((await relatedProblems(db, bus)).map((r) => r.problem.id)).toEqual([route]);

    await updateSetting(db, "related_min_score", 90);
    expect(await relatedProblems(db, bus)).toEqual([]);
  });

  it("re-embeds on edit, so related Problems follow the new wording", async () => {
    const bus = await post("Buses are always late", "The morning bus arrives late so students wait.");
    const outage = await post("Power outage every night", "Electricity goes at 9pm.");
    expect((await relatedProblems(db, bus)).map((r) => r.problem.id)).toEqual([]);

    await updateProblem(db, priya.id, bus, { ...base, title: "Voltage drops at night", description: "Power keeps failing in the evening.", tags: ["power"] } as ProblemInput);
    await embedProblem(db, meaning, bus);
    expect((await relatedProblems(db, bus)).map((r) => r.problem.id)).toEqual([outage]);
  });

  it("never compares vectors from different models", async () => {
    const bus = await post("Buses are always late", "The morning bus arrives late so students wait.");
    const train = await post("Trains delayed every day", "Our commute train is delayed and we keep waiting.");
    await embedProblem(db, wordEmbeddings, train); // now the two vectors come from different models
    expect(await relatedProblems(db, bus)).toEqual([]);
    expect(await embedMissing(db, wordEmbeddings)).toBe(1); // the other one catches up
    expect(await embedMissing(db, wordEmbeddings)).toBe(0);
  });
});

describe("duplicate warning while posting", () => {
  it("suggests existing Problems that mean the same as the draft", async () => {
    const train = await post("Trains delayed every day", "Our commute train is delayed and we keep waiting.");
    await post("Drinking water tanker never comes", "The water tanker skips our street.");
    const suggestions = await similarToDraft(db, meaning, { title: "The bus is always late", description: "" });
    expect(suggestions.map((s) => s.problem.id)).toEqual([train]);
  });

  it("says nothing until there are a few words", async () => {
    await post("Trains delayed every day", "Our commute train is delayed and we keep waiting.");
    expect(await similarToDraft(db, meaning, { title: "bus" })).toEqual([]);
  });
});

describe("search", () => {
  it("finds exact words, and Problems that only match by meaning", async () => {
    const exact = await post("Buses are always late", "The morning bus arrives late so students wait.");
    const meaningOnly = await post("Trains delayed every day", "Our commute train is delayed and we keep waiting.");
    await post("Drinking water tanker never comes", "The water tanker skips our street.");

    const results = await search(db, meaning, "bus late");
    const ids = results.problems.map((h) => h.problem.id);
    expect(ids).toEqual([exact, meaningOnly]); // words + meaning beats meaning alone
    expect(results.problems[0].matchedWords).toBe(true);
    expect(results.problems[1].matchedWords).toBe(false);
  });

  it("finds Clans and people by name, and ignores tiny queries", async () => {
    await createClan(db, priya.id, { name: "Bus Fixers", description: "We fix bus timings." });
    await ensureUser(db, { authId: "test|busy", name: "Busisiwe Dlamini" });
    const results = await search(db, meaning, "bus");
    expect(results.clans.map((c) => c.name)).toEqual(["Bus Fixers"]);
    expect(results.people.map((p) => p.name)).toEqual(["Busisiwe Dlamini"]);
    expect((await search(db, meaning, " b ")).problems).toEqual([]);
  });

  it("treats % and _ as plain characters", async () => {
    await post("Fees went up 100% overnight", "School fees doubled with no notice.");
    expect((await search(db, wordEmbeddings, "100%")).problems).toHaveLength(1);
    expect((await search(db, wordEmbeddings, "%%")).problems).toHaveLength(0);
  });
});

describe("built-in word provider", () => {
  it("matches shared words and word forms, and is the same every time", async () => {
    const [a, b, c, again] = await wordEmbeddings.embed(["Power cuts every night", "power cut at night again", "School fees went up", "Power cuts every night"], "document");
    const cos = (x: number[], y: number[]) => x.reduce((s, v, i) => s + v * y[i], 0);
    expect(cos(a, b)).toBeGreaterThan(cos(a, c));
    expect(again).toEqual(a);
    expect(a).toHaveLength(1024);
  });
});
