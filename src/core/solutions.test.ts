import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { approveJoin, createClan, requestToJoin } from "./clans";
import { contribute } from "./contributions";
import { createProblem, getProblem } from "./problems";
import { updateSetting } from "./settings";
import {
  addSolutionFile,
  deleteSolution,
  intensityOf,
  listSolutions,
  listSurvivors,
  proposeSolution,
  starSolution,
  unstarSolution,
} from "./solutions";
import { listTrendingProblems } from "./trending";
import { ensureUser, type User } from "./users";

let db: Db;
let close: () => Promise<void>;
let author: User;
let solver: User;
let problemId: string;
let n = 0;
const person = (name: string) => ensureUser(db, { authId: `test|${name}|${n++}`, name });
const fix = "Ask the depot for the GPS feed and publish real arrival times on a free page.";

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  author = await person("Priya");
  solver = await person("Arun");
  const created = await createProblem(db, author.id, {
    title: "Bus tracking app shows wrong times",
    description: "The official app says the bus is two minutes away when it hasn't left the depot.",
    whoExperiences: "Commuters",
    frequency: "daily",
    impact: "high",
    tags: ["transport"],
  });
  if (!created.ok) throw new Error("setup");
  problemId = created.problem.id;
  // Small thresholds keep the tests readable: 2 faced + 3 normal stars make a Starred Survivor.
  await updateSetting(db, "starred_min_faced", 2);
  await updateSetting(db, "starred_min_normal", 3);
});
afterEach(async () => {
  await close();
});

async function propose(by = solver, input: Partial<{ body: string; links: string[]; clanId: string | null }> = {}) {
  const r = await proposeSolution(db, by.id, problemId, { body: fix, ...input });
  if (!r.ok) throw new Error(JSON.stringify(r));
  return r.solutionId;
}

describe("proposing a Solution", () => {
  it("records it, makes the proposer a Survivor and counts as Trending activity", async () => {
    const id = await propose(solver, { links: ["https://example.com/bus"] });
    const [view] = await listSolutions(db, problemId, null);
    expect(view).toMatchObject({ id, body: fix, links: ["https://example.com/bus"], author: { name: "Arun" }, clan: null, starred: false });
    expect(await listSurvivors(db, problemId)).toMatchObject([{ kind: "person", name: "Arun", starred: false, solutions: 1 }]);
    expect((await listTrendingProblems(db)).map((p) => p.id)).toEqual([problemId]);
  });

  it("refuses short text, bad links, a Clan you're not in, and a missing Problem", async () => {
    const r = await proposeSolution(db, solver.id, problemId, { body: "too short", links: ["http://insecure.example"] });
    expect(r).toMatchObject({ ok: false, errors: { body: expect.any(String), links: "Links must start with https://." } });

    const other = await person("Meena");
    const clan = await createClan(db, other.id, { name: "Bus Fixers" });
    if (!clan.ok) throw new Error("setup");
    const notMember = await proposeSolution(db, solver.id, problemId, { body: fix, clanId: clan.clan.id });
    expect(notMember).toMatchObject({ ok: false, errors: { clanId: expect.any(String) } });

    expect(await proposeSolution(db, solver.id, "00000000-0000-0000-0000-000000000000", { body: fix })).toEqual({ ok: false, reason: "not_found" });
  });

  it("can be proposed for the author's Clan, which becomes the Survivor", async () => {
    const clan = await createClan(db, solver.id, { name: "Bus Fixers" });
    if (!clan.ok) throw new Error("setup");
    await propose(solver, { clanId: clan.clan.id });
    expect(await listSurvivors(db, problemId)).toMatchObject([{ kind: "clan", name: "Bus Fixers" }]);
  });

  it("only the author can delete it or attach files", async () => {
    const id = await propose();
    const file = { name: "plan.pdf", contentType: "application/pdf", size: 1000, storageKey: "k1" };
    expect(await addSolutionFile(db, author.id, id, file)).toEqual({ ok: false, error: "not_found" });
    expect(await addSolutionFile(db, solver.id, id, file)).toEqual({ ok: true });
    expect((await listSolutions(db, problemId, null))[0].files).toMatchObject([{ name: "plan.pdf" }]);
    expect(await deleteSolution(db, author.id, id)).toEqual({ ok: false });
    expect(await deleteSolution(db, solver.id, id)).toEqual({ ok: true, storageKeys: ["k1"] });
    expect(await listSolutions(db, problemId, null)).toEqual([]);
  });
});

describe("stars", () => {
  it("are faced from people who face the Problem and normal from everyone else; one each, removable", async () => {
    const id = await propose();
    const faces = await person("Faces");
    const fan = await person("Fan");
    await contribute(db, faces.id, problemId, {});
    expect(await starSolution(db, faces.id, id)).toEqual({ ok: true, kind: "faced" });
    expect(await starSolution(db, fan.id, id)).toEqual({ ok: true, kind: "normal" });
    expect(await starSolution(db, fan.id, id)).toEqual({ ok: true, kind: "normal" }); // twice = once
    let [view] = await listSolutions(db, problemId, fan.id);
    expect(view.stars).toEqual({ faced: 1, normal: 1, total: 2 });
    expect(view.myStar).toBe("normal");

    await unstarSolution(db, fan.id, id);
    [view] = await listSolutions(db, problemId, fan.id);
    expect(view.stars).toEqual({ faced: 1, normal: 0, total: 1 });
    expect(view.myStar).toBeNull();
  });

  it("can't come from the author or members of the Solution's Clan", async () => {
    const clan = await createClan(db, solver.id, { name: "Bus Fixers" });
    if (!clan.ok) throw new Error("setup");
    const mate = await person("Mate");
    await requestToJoin(db, mate.id, clan.clan.id);
    await approveJoin(db, solver.id, clan.clan.id, mate.id);
    const id = await propose(solver, { clanId: clan.clan.id });

    expect(await starSolution(db, solver.id, id)).toEqual({ ok: false, reason: "own_solution" });
    expect(await starSolution(db, mate.id, id)).toEqual({ ok: false, reason: "own_clan" });
    const [view] = await listSolutions(db, problemId, mate.id);
    expect(view.canStar).toBe(false);
  });

  it("make a Starred Survivor at the thresholds, which makes the Problem Solved; removing a star un-solves it", async () => {
    const id = await propose();
    const facers = [await person("F1"), await person("F2")];
    const others = [await person("N1"), await person("N2"), await person("N3")];
    for (const f of facers) {
      await contribute(db, f.id, problemId, {});
      await starSolution(db, f.id, id);
    }
    for (const o of others.slice(0, 2)) await starSolution(db, o.id, id);
    expect((await getProblem(db, problemId))?.status).toBe("open"); // 2 faced + 2 normal: not yet

    await starSolution(db, others[2].id, id);
    expect((await listSolutions(db, problemId, null))[0].starred).toBe(true);
    expect((await getProblem(db, problemId))?.status).toBe("solved");
    expect(await listSurvivors(db, problemId)).toMatchObject([{ name: "Arun", starred: true }]);

    // A Solved Problem still takes new Solutions.
    expect((await proposeSolution(db, (await person("Late")).id, problemId, { body: fix })).ok).toBe(true);

    await unstarSolution(db, others[0].id, id);
    expect((await getProblem(db, problemId))?.status).toBe("open");
  });

  it("thresholds are settings: raising them un-solves without touching stars", async () => {
    const id = await propose();
    for (const name of ["F1", "F2"]) {
      const f = await person(name);
      await contribute(db, f.id, problemId, {});
      await starSolution(db, f.id, id);
    }
    for (const name of ["N1", "N2", "N3"]) await starSolution(db, (await person(name)).id, id);
    expect((await getProblem(db, problemId))?.status).toBe("solved");
    await updateSetting(db, "starred_min_normal", 15);
    expect((await getProblem(db, problemId))?.status).toBe("open");
  });

  it("glow brighter as they grow", () => {
    expect([0, 1, 2, 3, 6, 12, 20, 99].map(intensityOf)).toEqual([0, 1, 1, 2, 3, 4, 5, 5]);
  });
});
