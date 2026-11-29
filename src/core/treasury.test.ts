import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { setRoleByEmailOrId, setVerified } from "./admin";
import { createClan } from "./clans";
import { contribute } from "./contributions";
import { createProblem } from "./problems";
import { updateSetting } from "./settings";
import { proposeSolution, starSolution, unstarSolution } from "./solutions";
import { acceptWork, applyForPrecious, assignPrecious, createPrecious, submitWork } from "./treasure-hunt";
import { getTreasury } from "./treasury";
import { ensureUser, type User } from "./users";

let db: Db;
let close: () => Promise<void>;
let solver: User;
let n = 0;
const person = (name: string) => ensureUser(db, { authId: `test|${name}|${n++}`, name });
const fix = "We filed a ward complaint with photos and it was fixed in a week.";

async function problem(title: string) {
  const author = await person("Author");
  const r = await createProblem(db, author.id, { title, description: "Something that keeps happening here.", whoExperiences: "Residents", frequency: "weekly", impact: "high", tags: ["local"] });
  if (!r.ok) throw new Error("setup");
  return r.problem.id;
}

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  solver = await person("Solver");
  await updateSetting(db, "starred_min_faced", 1);
  await updateSetting(db, "starred_min_normal", 1);
});
afterEach(async () => {
  await close();
});

describe("Treasury", () => {
  it("counts Starred Survivor wins and solutions proposed for a person, and follows star changes", async () => {
    const solved = await problem("Streetlights off");
    const tried = await problem("Drains overflow");
    const s1 = await proposeSolution(db, solver.id, solved, { body: fix });
    await proposeSolution(db, solver.id, tried, { body: fix });
    if (!s1.ok) throw new Error("setup");
    const facer = await person("Facer");
    const fan = await person("Fan");
    await contribute(db, facer.id, solved, {});
    await starSolution(db, facer.id, s1.solutionId);
    await starSolution(db, fan.id, s1.solutionId);

    let t = await getTreasury(db, { userId: solver.id });
    expect(t.starredWins.map((p) => p.title)).toEqual(["Streetlights off"]);
    expect(t.solutionsProposed.map((p) => p.title)).toEqual(["Drains overflow"]);

    await unstarSolution(db, fan.id, s1.solutionId);
    t = await getTreasury(db, { userId: solver.id });
    expect(t.starredWins).toEqual([]);
    expect(t.solutionsProposed.map((p) => p.title).sort()).toEqual(["Drains overflow", "Streetlights off"]);
  });

  it("credits Clans for Solutions proposed on their behalf", async () => {
    const clan = await createClan(db, solver.id, { name: "Fixers" });
    if (!clan.ok) throw new Error("setup");
    await proposeSolution(db, solver.id, await problem("Potholes"), { body: fix, clanId: clan.clan.id });
    const t = await getTreasury(db, { clanId: clan.clan.id });
    expect(t.solutionsProposed.map((p) => p.title)).toEqual(["Potholes"]);
  });

  it("lists completed Treasure Hunt jobs", async () => {
    const team = await person("Team");
    await setRoleByEmailOrId(db, team.id, "admin");
    const ngo = await person("NGO");
    await setVerified(db, team.id, ngo.id, true);
    const hunt = await createPrecious(db, ngo.id, { title: "Map broken streetlights", description: "Walk the ward and map every broken light.", rewardAmount: 500, rewardCurrency: "INR" });
    if (!hunt.ok || !("id" in hunt)) throw new Error("setup");
    const app = await applyForPrecious(db, solver.id, hunt.id, { pitch: "I live there and can do it this week." });
    if (!app.ok || !("id" in app)) throw new Error("setup");
    await assignPrecious(db, ngo.id, hunt.id, app.id, new Date(Date.now() + 864e5));
    await submitWork(db, solver.id, hunt.id, { body: "All lights are mapped in the linked sheet." });
    expect((await getTreasury(db, { userId: solver.id })).huntsCompleted).toEqual([]);
    await acceptWork(db, ngo.id, hunt.id);
    expect((await getTreasury(db, { userId: solver.id })).huntsCompleted).toMatchObject([{ title: "Map broken streetlights", reward: { amount: 500, currency: "INR" } }]);
  });
});
