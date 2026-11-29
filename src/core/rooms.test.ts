import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import { eq } from "drizzle-orm";
import { schema, type Db } from "./db";
import { ensureUser, SUSPENDED_MESSAGE, type User } from "./users";
import { approveJoin, createClan, requestToJoin } from "./clans";
import { createProblem, getProblem, updateProblem } from "./problems";
import { listTrendingProblems } from "./trending";
import { clansWorkingOn, getRoom, listMessages, listRooms, openRoom, postMessage } from "./rooms";

let db: Db;
let close: () => Promise<void>;
let owner: User;
let member: User;
let outsider: User;
let clanId: string;

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  owner = await ensureUser(db, { authId: "test|priya", name: "Priya" });
  member = await ensureUser(db, { authId: "test|arun", name: "Arun" });
  outsider = await ensureUser(db, { authId: "test|meena", name: "Meena" });
  const created = await createClan(db, owner.id, { name: "Bus Fixers" });
  if (!created.ok) throw new Error("setup failed");
  clanId = created.clan.id;
  await requestToJoin(db, member.id, clanId);
  await approveJoin(db, owner.id, clanId, member.id);
});
afterEach(async () => {
  await close();
});

async function post(title: string, by: User = outsider): Promise<string> {
  const created = await createProblem(db, by.id, {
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

async function generalRoomId(as: User = owner): Promise<string> {
  const rooms = await listRooms(db, as.id, clanId);
  const general = rooms?.find((r) => r.kind === "general");
  if (!general) throw new Error("no General room");
  return general.id;
}

describe("the General room", () => {
  it("exists for every new Clan and is listed for members only", async () => {
    const rooms = await listRooms(db, member.id, clanId);
    expect(rooms?.map((r) => [r.kind, r.name])).toEqual([["general", "General"]]);
    expect(await listRooms(db, outsider.id, clanId)).toBeNull();
  });
});

describe("chatting in a room", () => {
  it("lets members post and read messages oldest first, and fetch only what is new", async () => {
    const roomId = await generalRoomId();
    const first = await postMessage(db, owner.id, roomId, "  Welcome to the Clan!  ");
    if (!first.ok) throw new Error("expected success");
    expect(first.message).toMatchObject({ body: "Welcome to the Clan!", author: { name: "Priya" } });
    await new Promise((r) => setTimeout(r, 3));
    await postMessage(db, member.id, roomId, "Thanks! Where do we start?");

    const all = await listMessages(db, member.id, roomId);
    expect(all?.map((m) => m.body)).toEqual(["Welcome to the Clan!", "Thanks! Where do we start?"]);

    const after = await listMessages(db, member.id, roomId, { after: all![0] });
    expect(after?.map((m) => m.body)).toEqual(["Thanks! Where do we start?"]);
    const since = await listMessages(db, member.id, roomId, { since: all![1].createdAt }); // inclusive
    expect(since?.map((m) => m.body)).toEqual(["Thanks! Where do we start?"]);
  });

  it("refuses an empty or over-long message", async () => {
    const roomId = await generalRoomId();
    expect(await postMessage(db, owner.id, roomId, "   ")).toEqual({ ok: false, error: "Write something first." });
    expect(await postMessage(db, owner.id, roomId, "x".repeat(2001))).toEqual({
      ok: false,
      error: "A message can be at most 2000 characters.",
    });
  });

  it("is closed to non-members: they cannot see the room, its messages, or post", async () => {
    const roomId = await generalRoomId();
    await postMessage(db, owner.id, roomId, "Secret plans");

    expect(await getRoom(db, outsider.id, roomId)).toBeNull();
    expect(await listMessages(db, outsider.id, roomId)).toBeNull();
    expect(await postMessage(db, outsider.id, roomId, "Let me in")).toEqual({ ok: false, error: "not_found" });
    expect(await listMessages(db, null, roomId)).toBeNull(); // signed out
    expect((await listMessages(db, member.id, roomId))?.map((m) => m.body)).toEqual(["Secret plans"]);
  });
});

describe("Problem Rooms", () => {
  it("are opened by the Owner only, once per Problem per Clan", async () => {
    const problemId = await post("Bus timings are never updated");
    expect(await openRoom(db, member.id, clanId, problemId)).toEqual({ ok: false, reason: "not_owner" });
    expect(await openRoom(db, outsider.id, clanId, problemId)).toEqual({ ok: false, reason: "not_owner" });

    const opened = await openRoom(db, owner.id, clanId, problemId);
    if (!opened.ok) throw new Error("expected success");
    expect(opened.room).toMatchObject({ kind: "problem", name: "Bus timings are never updated", problemId });

    expect(await openRoom(db, owner.id, clanId, problemId)).toEqual({
      ok: false,
      reason: "already_open",
      roomId: opened.room.id,
      clanSlug: "bus-fixers",
    });
    expect(await openRoom(db, owner.id, clanId, "00000000-0000-4000-8000-000000000000")).toEqual({ ok: false, reason: "not_found" });

    const rooms = await listRooms(db, member.id, clanId);
    expect(rooms?.map((r) => r.name)).toEqual(["General", "Bus timings are never updated"]);
    expect(await getRoom(db, outsider.id, opened.room.id)).toBeNull();

    // The Room is named after the Problem as it is now, not as it was when the Room opened.
    const edit = await updateProblem(db, outsider.id, problemId, {
      title: "Bus app shows wrong timings",
      description: "The college bus app shows old timings, so students miss the bus every week.",
      whoExperiences: "College students",
      frequency: "weekly",
      impact: "high",
      tags: ["transport"],
    });
    expect(edit.ok).toBe(true);
    expect((await getRoom(db, member.id, opened.room.id))?.name).toBe("Bus app shows wrong timings");
  });

  it("mark the Problem as Being solved and list the Clans working on it", async () => {
    const problemId = await post("Bus timings are never updated");
    expect((await getProblem(db, problemId))?.status).toBe("open");
    expect(await clansWorkingOn(db, problemId)).toEqual([]);

    await openRoom(db, owner.id, clanId, problemId);
    expect((await getProblem(db, problemId))?.status).toBe("being_solved");
    expect((await clansWorkingOn(db, problemId)).map((c) => c.name)).toEqual(["Bus Fixers"]);
  });

  it("count as Trending activity", async () => {
    const problemId = await post("Bus timings are never updated");
    expect((await listTrendingProblems(db)).map((p) => p.id)).toEqual([]);
    await openRoom(db, owner.id, clanId, problemId);
    expect((await listTrendingProblems(db)).map((p) => p.id)).toEqual([problemId]);
  });
});

describe("suspended members", () => {
  it("can still read the Room but can't post messages until the suspension is lifted", async () => {
    const roomId = await generalRoomId();
    await db.update(schema.users).set({ suspendedAt: new Date() }).where(eq(schema.users.id, member.id));
    expect(await postMessage(db, member.id, roomId, "Can I still talk?")).toEqual({ ok: false, error: SUSPENDED_MESSAGE });
    expect(await listMessages(db, member.id, roomId)).toEqual([]); // reading still works
    await db.update(schema.users).set({ suspendedAt: null }).where(eq(schema.users.id, member.id));
    expect((await postMessage(db, member.id, roomId, "Back again.")).ok).toBe(true);
  });
});
