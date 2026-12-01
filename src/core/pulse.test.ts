import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { ensureUser, type User } from "./users";
import { createProblem } from "./problems";
import { contribute } from "./contributions";
import { proposeSolution, starSolution } from "./solutions";
import { approveJoin, createClan, requestToJoin } from "./clans";
import { openRoom, postMessage } from "./rooms";
import { getPulse } from "./pulse";

let db: Db;
let close: () => Promise<void>;
let selvi: User;
let ramesh: User;
let priya: User;

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  selvi = await ensureUser(db, { authId: "test|selvi", name: "Selvi" });
  ramesh = await ensureUser(db, { authId: "test|ramesh", name: "Ramesh" });
  priya = await ensureUser(db, { authId: "test|priya", name: "Priya" });
});
afterEach(async () => {
  await close();
});

describe("the community pulse", () => {
  it("shows what happened, newest first, with the counts", async () => {
    const r = await createProblem(db, selvi.id, {
      title: "Corporation water only at 4am",
      description: "Water comes at 4am for twenty minutes, so families wake up every night.",
      whoExperiences: "Families",
      frequency: "weekly",
      impact: "high",
      tags: ["water"],
    });
    if (!r.ok) throw new Error("setup");
    await contribute(db, ramesh.id, r.problem.id, { experience: "Same in our street." });
    const s = await proposeSolution(db, priya.id, r.problem.id, { body: "Built an SMS alert that texts residents 30 minutes before the water comes." });
    if (!s.ok) throw new Error("setup");
    await starSolution(db, ramesh.id, s.solutionId);

    const { counts, events } = await getPulse(db);
    expect(counts).toMatchObject({ people: 3, problems: 1, facing: 1, solutions: 1, solved: 0, paidJobsDone: 0 });
    expect(events.map((e) => `${e.who} ${e.text}`)).toEqual([
      "Ramesh says the fix for “Corporation water only at 4am” worked for them",
      "Priya proposed a fix for “Corporation water only at 4am”",
      "Ramesh faces “Corporation water only at 4am” too, and shared what happened",
      "Selvi posted “Corporation water only at 4am”",
    ]);
  });

  it("shows that a Clan started work, but never what happens inside its private Room", async () => {
    const r = await createProblem(db, selvi.id, {
      title: "School lab has no microscopes",
      description: "Students only read about experiments because the lab has no microscopes.",
      whoExperiences: "Students",
      frequency: "daily",
      impact: "high",
      tags: ["education"],
    });
    if (!r.ok) throw new Error("setup");
    const clan = await createClan(db, priya.id, { name: "Class 12 Science" });
    if (!clan.ok) throw new Error("setup");
    await requestToJoin(db, ramesh.id, clan.clan.id);
    await approveJoin(db, priya.id, clan.clan.id, ramesh.id);
    const room = await openRoom(db, priya.id, clan.clan.id, r.problem.id);
    if (!room.ok) throw new Error("setup");
    await postMessage(db, ramesh.id, room.room.id, "Secret plan: microscopes cost ₹4,500 each.");

    const text = (await getPulse(db)).events.map((e) => `${e.who} ${e.text}`).join("\n");
    expect(text).toContain("Class 12 Science started working on “School lab has no microscopes”");
    expect(text).toContain("Priya started the Clan “Class 12 Science”");
    expect(text).not.toContain("Secret plan");
  });
});
