import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { ensureUser, type User } from "./users";
import { createProblem } from "./problems";
import { contribute } from "./contributions";
import { proposeSolution, starSolution } from "./solutions";
import { updateSetting } from "./settings";
import { getProblemTimeline } from "./timeline";

let db: Db;
let close: () => Promise<void>;
let people: User[];

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  people = [];
  for (const name of ["Selvi", "Ramesh", "Priya", "Kavya", "Murugan"]) people.push(await ensureUser(db, { authId: `test|${name}`, name }));
});
afterEach(async () => {
  await close();
});

describe("a problem's timeline", () => {
  it("tells the problem's story in order, up to Solved", async () => {
    // Small thresholds so a handful of people can carry it all the way.
    await updateSetting(db, "validated_min_people", 2);
    await updateSetting(db, "validated_min_written", 1);
    await updateSetting(db, "starred_min_faced", 1);
    await updateSetting(db, "starred_min_normal", 1);
    const [selvi, ramesh, priya, kavya, murugan] = people;
    const r = await createProblem(db, selvi.id, {
      title: "Corporation water only at 4am",
      description: "Water comes at 4am for twenty minutes, so families wake up every night.",
      whoExperiences: "Families",
      frequency: "weekly",
      impact: "high",
      tags: ["water"],
    });
    if (!r.ok) throw new Error("setup");
    const id = r.problem.id;
    await contribute(db, ramesh.id, id, {});
    await contribute(db, kavya.id, id, { experience: "Same in our street, my mother wakes at 3:45." });
    const s = await proposeSolution(db, priya.id, id, { body: "Built an SMS alert that texts residents 30 minutes before the water comes." });
    if (!s.ok) throw new Error("setup");
    await starSolution(db, ramesh.id, s.solutionId);
    await starSolution(db, murugan.id, s.solutionId);

    const t = await getProblemTimeline(db, id);
    expect(t.map((e) => e.kind)).toEqual(["posted", "first_face", "story", "validated", "solution", "first_star", "star_goal", "solved"]);
    expect(t.map((e) => e.text)).toEqual([
      "Selvi posted it",
      "Ramesh was the first to say “I face this too”",
      "Kavya shared the first story of what happened",
      "Validated: 2 people face it, 1 shared their story",
      "Priya proposed fix #1",
      "Ramesh said fix #1 worked for them",
      "1 person who faces it said fix #1 worked",
      "Solved: fix #1 worked for 1 who face it and 1 others",
    ]);
    for (let i = 1; i < t.length; i++) expect(t[i].at.getTime()).toBeGreaterThanOrEqual(t[i - 1].at.getTime());
  });

  it("shows only that it was posted when nothing has happened yet, and nothing for unknown ids", async () => {
    const r = await createProblem(db, people[0].id, {
      title: "Ration shop closed on weekdays",
      description: "The ration shop opens only on Sunday mornings, so working people lose a day.",
      whoExperiences: "Workers",
      frequency: "weekly",
      impact: "medium",
      tags: ["ration"],
    });
    if (!r.ok) throw new Error("setup");
    expect((await getProblemTimeline(db, r.problem.id)).map((e) => e.text)).toEqual(["Selvi posted it"]);
    expect(await getProblemTimeline(db, "not-a-uuid")).toEqual([]);
    expect(await getProblemTimeline(db, "00000000-0000-0000-0000-000000000000")).toEqual([]);
  });
});
