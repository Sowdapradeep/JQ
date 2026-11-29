import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb } from "./testing/test-db";
import { schema, type Db } from "./db";
import { contribute } from "./contributions";
import {
  followTag,
  followUser,
  getFollowInfo,
  isFollowing,
  listForYou,
  problemsByAuthor,
  problemsFacedBy,
  problemsWithTag,
  unfollowTag,
  unfollowUser,
} from "./follows";
import { createProblem, type ProblemInput } from "./problems";
import { listPickOptions, savePicks } from "./profiles";
import { ensureUser, type User } from "./users";

let db: Db;
let close: () => Promise<void>;
let me: User;
let arun: User;
let meena: User;

const base = { description: "Something that keeps happening to people here.", whoExperiences: "Residents", frequency: "weekly", impact: "high" } satisfies Partial<ProblemInput>;
async function post(author: User, title: string, tags: string[]) {
  const r = await createProblem(db, author.id, { ...base, title, tags } as ProblemInput);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  await new Promise((res) => setTimeout(res, 3)); // distinct creation times
  return r.problem.id;
}

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  me = await ensureUser(db, { authId: "test|me", name: "Me" });
  arun = await ensureUser(db, { authId: "test|arun", name: "Arun" });
  meena = await ensureUser(db, { authId: "test|meena", name: "Meena" });
});
afterEach(async () => {
  await close();
});

describe("following people", () => {
  it("follow and unfollow, seen from both sides; following twice is harmless", async () => {
    expect(await followUser(db, me.id, arun.id)).toEqual({ ok: true });
    expect(await followUser(db, me.id, arun.id)).toEqual({ ok: true });
    expect(await isFollowing(db, me.id, arun.id)).toBe(true);
    expect((await getFollowInfo(db, me.id)).following.map((p) => p.name)).toEqual(["Arun"]);
    expect((await getFollowInfo(db, arun.id)).followers.map((p) => p.name)).toEqual(["Me"]);

    await unfollowUser(db, me.id, arun.id);
    expect(await isFollowing(db, me.id, arun.id)).toBe(false);
    expect((await getFollowInfo(db, arun.id)).followers).toEqual([]);
  });

  it("refuses following yourself or someone who doesn't exist", async () => {
    expect(await followUser(db, me.id, me.id)).toEqual({ ok: false, reason: "self" });
    expect(await followUser(db, me.id, "00000000-0000-0000-0000-000000000000")).toEqual({ ok: false, reason: "not_found" });
    expect(await followUser(db, me.id, "nonsense")).toEqual({ ok: false, reason: "not_found" });
  });
});

describe("following tags", () => {
  it("follows existing tags by any spelling, and unfollows", async () => {
    await post(arun, "Buses skip the stop", ["public-transport"]);
    expect(await followTag(db, me.id, " Public Transport ")).toEqual({ ok: true });
    expect((await getFollowInfo(db, me.id)).tags).toEqual(["public-transport"]);
    expect(await followTag(db, me.id, "never-used")).toEqual({ ok: false, reason: "not_found" });
    await unfollowTag(db, me.id, "public-transport");
    expect((await getFollowInfo(db, me.id)).tags).toEqual([]);
  });
});

describe("For-you feed", () => {
  it("puts Problems by people I follow and tags I follow first, then the rest, never my own", async () => {
    const plain = await post(meena, "Streetlights are off", ["safety"]);
    const fromArun = await post(arun, "Market road floods", ["drains"]);
    const tagged = await post(meena, "Water tanker is late", ["water"]);
    await post(me, "My own problem", ["water"]);

    await followUser(db, me.id, arun.id);
    await followTag(db, me.id, "water");
    const feed = await listForYou(db, me.id);
    expect(feed.map((i) => i.problem.id)).toEqual([fromArun, tagged, plain]);
    expect(feed[0].reasons).toEqual(["following"]);
    expect(feed[1].reasons).toEqual(["tag"]);
  });

  it("works for someone who follows nobody, from their interests", async () => {
    const other = await post(arun, "Fees went up", ["fees"]);
    const transport = await post(arun, "Bus never comes", ["transport"]);
    const options = await listPickOptions(db);
    const pick = (list: { id: string; name: string }[], name: string) => list.find((o) => o.name === name)!.id;
    await savePicks(db, me.id, { skillIds: [pick(options.skills, "Teaching")], interestIds: [pick(options.interests, "Transport")] });

    const feed = await listForYou(db, me.id);
    expect(feed.map((i) => i.problem.id)).toEqual([transport, other]); // interest match first, newest otherwise
    expect(feed[0].reasons).toEqual(["interest"]);
  });

  it("leaves out Problems older than the window", async () => {
    const old = await post(arun, "Old problem", ["water"]);
    await db.update(schema.problems).set({ createdAt: new Date(Date.now() - 90 * 864e5) }).where(eq(schema.problems.id, old));
    expect(await listForYou(db, me.id)).toEqual([]);
  });
});

describe("profile lists", () => {
  it("lists a person's Problems, the Problems they face, and a tag's Problems", async () => {
    const mine = await post(arun, "Buses skip the stop", ["transport"]);
    const faced = await post(meena, "Water tanker is late", ["water"]);
    await contribute(db, arun.id, faced, {});
    expect((await problemsByAuthor(db, arun.id)).map((p) => p.id)).toEqual([mine]);
    expect((await problemsFacedBy(db, arun.id)).map((p) => p.id)).toEqual([faced]);
    expect((await problemsWithTag(db, "Transport"))?.problems.map((p) => p.id)).toEqual([mine]);
    expect(await problemsWithTag(db, "unknown")).toBeNull();
  });
});
