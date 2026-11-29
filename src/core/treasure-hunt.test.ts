import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { setRoleByEmailOrId, setVerified } from "./admin";
import { approveJoin, createClan, requestToJoin } from "./clans";
import { listNotifications } from "./notifications";
import {
  acceptWork,
  applyForPrecious,
  assignPrecious,
  completedHunts,
  createPrecious,
  getPrecious,
  listPrecious,
  reassignPrecious,
  reopenPrecious,
  sendBackWork,
  starSubmission,
  submitWork,
} from "./treasure-hunt";
import { ensureUser, type User } from "./users";

let db: Db;
let close: () => Promise<void>;
let ngo: User;
let anu: User;
let ravi: User;
let fan: User;

const job = { title: "Map every broken streetlight in Ward 12", description: "Walk the ward, photograph each broken light and list them with GPS points.", rewardAmount: 15000, rewardCurrency: "INR" };
const pitch = "I live in Ward 12 and can finish this in a week.";
const work = { body: "All 48 broken lights are mapped; the sheet and photos are linked.", links: ["https://example.com/sheet"] };
const day = 864e5;
const now = new Date("2026-11-20T10:00:00Z");
const inDays = (n: number) => new Date(now.getTime() + n * day);

let preciousId: string;
async function setup() {
  const created = await createPrecious(db, ngo.id, job);
  if (!created.ok || !("id" in created)) throw new Error(JSON.stringify(created));
  preciousId = created.id;
  const a = await applyForPrecious(db, anu.id, preciousId, { pitch });
  const r = await applyForPrecious(db, ravi.id, preciousId, { pitch });
  if (!a.ok || !r.ok || !("id" in a) || !("id" in r)) throw new Error("apply failed");
  return { anuApp: a.id, raviApp: r.id };
}

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  const team = await ensureUser(db, { authId: "test|team", name: "Team", email: "team@x.example" });
  await setRoleByEmailOrId(db, team.id, "admin");
  ngo = await ensureUser(db, { authId: "test|ngo", name: "Light Up NGO" });
  anu = await ensureUser(db, { authId: "test|anu", name: "Anu" });
  ravi = await ensureUser(db, { authId: "test|ravi", name: "Ravi" });
  fan = await ensureUser(db, { authId: "test|fan", name: "Fan" });
  await setVerified(db, team.id, ngo.id, true);
});
afterEach(async () => {
  await close();
});

describe("posting", () => {
  it("only verified accounts can post, with a valid reward; it lists in the Treasure Hunt tab", async () => {
    expect(await createPrecious(db, anu.id, job)).toEqual({ ok: false, reason: "not_verified" });
    expect(await createPrecious(db, ngo.id, { ...job, rewardAmount: 0, rewardCurrency: "XYZ" })).toMatchObject({
      ok: false,
      errors: { rewardAmount: expect.any(String), rewardCurrency: expect.any(String) },
    });
    await setup();
    const [listed] = await listPrecious(db);
    expect(listed).toMatchObject({ title: job.title, status: "open", reward: { amount: 15000, currency: "INR" }, applications: 2 });
  });
});

describe("applying", () => {
  it("people or Clans (by a member) apply once; the poster can't apply to their own", async () => {
    await setup();
    expect(await applyForPrecious(db, anu.id, preciousId, { pitch })).toEqual({ ok: false, reason: "already_applied" });
    expect(await applyForPrecious(db, ngo.id, preciousId, { pitch })).toEqual({ ok: false, reason: "own_hunt" });
    const clan = await createClan(db, fan.id, { name: "Night Owls" });
    if (!clan.ok) throw new Error("setup");
    const stranger = await ensureUser(db, { authId: "test|stranger", name: "Stranger" });
    expect(await applyForPrecious(db, stranger.id, preciousId, { pitch, clanId: clan.clan.id })).toEqual({ ok: false, reason: "not_member" });
    expect((await applyForPrecious(db, fan.id, preciousId, { pitch, clanId: clan.clan.id })).ok).toBe(true);
    expect((await listNotifications(db, ngo.id)).map((n) => n.text)).toContain("Anu applied to “Map every broken streetlight in Ward 12”");
  });

  it("the poster sees all applications; an applicant only their own", async () => {
    await setup();
    expect((await getPrecious(db, preciousId, ngo.id))?.applicationsVisible).toHaveLength(2);
    expect((await getPrecious(db, preciousId, anu.id))?.applicationsVisible.map((a) => a.applicant.name)).toEqual(["Anu"]);
    expect((await getPrecious(db, preciousId, fan.id))?.applicationsVisible).toEqual([]);
  });
});

describe("the job lifecycle", () => {
  it("assign → submit → send back → submit → accept, each step by the right person only", async () => {
    const { anuApp } = await setup();
    expect(await assignPrecious(db, anu.id, preciousId, anuApp, inDays(7), now)).toEqual({ ok: false, reason: "not_poster" });
    expect(await assignPrecious(db, ngo.id, preciousId, anuApp, inDays(-1), now)).toEqual({ ok: false, reason: "bad_deadline" });
    expect(await assignPrecious(db, ngo.id, preciousId, anuApp, inDays(7), now)).toEqual({ ok: true });
    expect(await assignPrecious(db, ngo.id, preciousId, anuApp, inDays(7), now)).toEqual({ ok: false, reason: "wrong_state" }); // one assignee
    expect((await getPrecious(db, preciousId, null))?.assignee?.applicant.name).toBe("Anu");

    expect(await submitWork(db, ravi.id, preciousId, work)).toEqual({ ok: false, reason: "not_assignee" });
    expect(await acceptWork(db, ngo.id, preciousId)).toEqual({ ok: false, reason: "wrong_state" }); // nothing submitted yet
    expect((await submitWork(db, anu.id, preciousId, work)).ok).toBe(true);
    expect((await getPrecious(db, preciousId, null))?.status).toBe("submitted");

    expect(await acceptWork(db, anu.id, preciousId)).toEqual({ ok: false, reason: "not_poster" }); // only the poster decides
    expect(await sendBackWork(db, ngo.id, preciousId, "")).toMatchObject({ ok: false, errors: { note: expect.any(String) } });
    expect(await sendBackWork(db, ngo.id, preciousId, "Add the GPS points please.")).toEqual({ ok: true });
    let view = await getPrecious(db, preciousId, anu.id);
    expect(view?.status).toBe("assigned");
    expect(view?.submissions.map((s) => [s.decision, s.note])).toEqual([["sent_back", "Add the GPS points please."]]);

    await submitWork(db, anu.id, preciousId, work);
    expect(await acceptWork(db, ngo.id, preciousId)).toEqual({ ok: true });
    view = await getPrecious(db, preciousId, anu.id);
    expect(view?.status).toBe("completed");
    expect(view?.submissions.map((s) => s.decision)).toEqual(["sent_back", "accepted"]);
    expect((await completedHunts(db, { userId: anu.id })).map((h) => h.title)).toEqual([job.title]);

    expect((await listNotifications(db, anu.id)).map((n) => n.type)).toEqual(["hunt_accepted", "hunt_sent_back", "hunt_assigned"]);
    expect((await listNotifications(db, ngo.id)).filter((n) => n.type === "hunt_submitted")).toHaveLength(2);
  });

  it("a Clan application can be submitted by any member of that Clan", async () => {
    const clan = await createClan(db, fan.id, { name: "Night Owls" });
    if (!clan.ok) throw new Error("setup");
    await requestToJoin(db, ravi.id, clan.clan.id);
    await approveJoin(db, fan.id, clan.clan.id, ravi.id);
    const created = await createPrecious(db, ngo.id, job);
    if (!created.ok || !("id" in created)) throw new Error("setup");
    const app = await applyForPrecious(db, fan.id, created.id, { pitch, clanId: clan.clan.id });
    if (!app.ok || !("id" in app)) throw new Error("setup");
    await assignPrecious(db, ngo.id, created.id, app.id, inDays(7), now);
    expect((await submitWork(db, ravi.id, created.id, work)).ok).toBe(true);
  });

  it("after a missed deadline the poster can reassign or reopen, but not before", async () => {
    const { anuApp, raviApp } = await setup();
    await assignPrecious(db, ngo.id, preciousId, anuApp, inDays(3), now);
    expect(await reassignPrecious(db, ngo.id, preciousId, raviApp, inDays(10), now)).toEqual({ ok: false, reason: "deadline_not_passed" });
    expect(await reopenPrecious(db, ngo.id, preciousId, now)).toEqual({ ok: false, reason: "deadline_not_passed" });

    const later = inDays(4);
    expect(await reassignPrecious(db, ngo.id, preciousId, anuApp, inDays(10), later)).toEqual({ ok: false, reason: "same_assignee" });
    expect(await reassignPrecious(db, anu.id, preciousId, raviApp, inDays(10), later)).toEqual({ ok: false, reason: "not_poster" });
    expect(await reassignPrecious(db, ngo.id, preciousId, raviApp, inDays(10), later)).toEqual({ ok: true });
    expect((await getPrecious(db, preciousId, null, later))?.assignee?.applicant.name).toBe("Ravi");

    const muchLater = inDays(11);
    expect(await reopenPrecious(db, ngo.id, preciousId, muchLater)).toEqual({ ok: true });
    const reopened = await getPrecious(db, preciousId, null, muchLater);
    expect(reopened?.status).toBe("open");
    expect(reopened?.assignee).toBeNull();
  });

  it("stars on submitted work are shown, decide nothing, and can't come from the poster or the worker", async () => {
    const { anuApp } = await setup();
    await assignPrecious(db, ngo.id, preciousId, anuApp, inDays(7), now);
    const sub = await submitWork(db, anu.id, preciousId, work);
    if (!sub.ok || !("id" in sub)) throw new Error("setup");
    expect(await starSubmission(db, anu.id, sub.id, true)).toEqual({ ok: false, reason: "own_hunt" });
    expect(await starSubmission(db, ngo.id, sub.id, true)).toEqual({ ok: false, reason: "own_hunt" });
    expect(await starSubmission(db, fan.id, sub.id, true)).toEqual({ ok: true });
    const view = await getPrecious(db, preciousId, fan.id);
    expect(view?.submissions[0]).toMatchObject({ stars: 1, myStar: true });
    expect(view?.status).toBe("submitted");
  });
});
