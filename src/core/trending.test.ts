import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { ensureUser, type User } from "./users";
import { createProblem } from "./problems";
import { contribute, withdrawContribution } from "./contributions";
import { listTrendingProblems, recordActivity } from "./trending";
import { updateSetting } from "./settings";

let db: Db;
let close: () => Promise<void>;
let author: User;
let members: User[];

const NOW = new Date("2026-11-14T12:00:00Z");
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 24 * 60 * 60 * 1000);

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  author = await ensureUser(db, { authId: "test|priya", name: "Priya" });
  members = [];
  for (let i = 0; i < 6; i++) members.push(await ensureUser(db, { authId: `test|m${i}`, name: `Member ${i}` }));
});
afterEach(async () => {
  await close();
});

async function post(title: string): Promise<string> {
  const created = await createProblem(db, author.id, {
    title,
    description: "The college bus app shows old timings, so students miss the bus every week.",
    whoExperiences: "College students",
    frequency: "weekly",
    impact: "high",
    tags: ["transport"],
  });
  if (!created.ok) throw new Error("setup failed");
  return created.problem.id;
}

/** `n` members faced the Problem `d` days ago. */
async function facedDaysAgo(problemId: string, n: number, d: number) {
  for (let i = 0; i < n; i++) {
    await recordActivity(db, { problemId, kind: "contribution", actorId: members[i].id, at: daysAgo(d) });
  }
}

const trendingIds = async () => (await listTrendingProblems(db, { now: NOW })).map((p) => p.id);

describe("Trending", () => {
  it("ranks a Problem with more recent activity above one with the same amount of older activity", async () => {
    const stale = await post("Stale problem");
    const fresh = await post("Fresh problem");
    await facedDaysAgo(stale, 2, 5);
    await facedDaysAgo(fresh, 2, 1);

    expect(await trendingIds()).toEqual([fresh, stale]);
  });

  it("ignores activity older than 7 days", async () => {
    const old = await post("Old hit");
    const quiet = await post("Quiet");
    const recent = await post("Recent");
    await facedDaysAgo(old, 6, 8);
    await facedDaysAgo(recent, 1, 6);

    expect(await trendingIds()).toEqual([recent]);
    expect(await trendingIds()).not.toContain(quiet);
  });

  it("counts a real 'I face this too' as activity, and undo removes it", async () => {
    const a = await post("Problem A");
    const b = await post("Problem B");
    await contribute(db, members[0].id, a, {});
    await contribute(db, members[0].id, a, { experience: "Editing my text is not new activity." });
    await contribute(db, members[1].id, b, {});
    await contribute(db, members[2].id, b, {});

    expect(await listTrendingProblems(db)).toMatchObject([{ id: b }, { id: a }]);

    await withdrawContribution(db, members[1].id, b);
    await withdrawContribution(db, members[2].id, b);
    expect((await listTrendingProblems(db)).map((p) => p.id)).toEqual([a]);
  });

  it("follows the weights in settings, so a new kind of activity needs no ranking change", async () => {
    const chatty = await post("Chatty");
    const faced = await post("Faced");
    await recordActivity(db, { problemId: chatty, kind: "clan_joined", at: daysAgo(1) });
    await facedDaysAgo(faced, 2, 1);
    expect(await trendingIds()).toEqual([faced, chatty]); // unknown kinds weigh 1

    expect(await updateSetting(db, "trending_weight_clan_joined", 3)).toEqual({ ok: true });
    expect(await trendingIds()).toEqual([chatty, faced]);

    await updateSetting(db, "trending_weight_clan_joined", 0); // switch a kind off
    expect(await trendingIds()).toEqual([faced]);
  });
});
