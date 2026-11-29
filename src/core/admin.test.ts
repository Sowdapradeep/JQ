import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { adminSettings, changeSetting, findPeople, isAdmin, isVerified, setRoleByEmailOrId, setVerified } from "./admin";
import { getSettings } from "./settings";
import { contribute } from "./contributions";
import { createProblem, getProblem } from "./problems";
import { ensureUser, type User } from "./users";

let db: Db;
let close: () => Promise<void>;
let admin: User;
let plain: User;
let ngo: User;

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  admin = await ensureUser(db, { authId: "test|team", name: "Team Member", email: "team@example.com" });
  plain = await ensureUser(db, { authId: "test|plain", name: "Plain User" });
  ngo = await ensureUser(db, { authId: "test|ngo", name: "Clean Water NGO", email: "hello@ngo.example" });
  await setRoleByEmailOrId(db, "Team@Example.com ", "admin");
});
afterEach(async () => {
  await close();
});

describe("admins", () => {
  it("are made from the command line by email or id, and can be removed", async () => {
    expect(await isAdmin(db, admin.id)).toBe(true);
    expect(await isAdmin(db, plain.id)).toBe(false);
    expect(await setRoleByEmailOrId(db, "nobody@example.com", "admin")).toBeNull();
    await setRoleByEmailOrId(db, admin.id, "user");
    expect(await isAdmin(db, admin.id)).toBe(false);
  });

  it("verify and un-verify accounts; nobody else can", async () => {
    expect(await setVerified(db, plain.id, ngo.id, true)).toEqual({ ok: false, reason: "not_admin" });
    expect(await isVerified(db, ngo.id)).toBe(false);
    expect(await setVerified(db, admin.id, ngo.id, true)).toEqual({ ok: true });
    expect(await isVerified(db, ngo.id)).toBe(true);
    expect(await setVerified(db, admin.id, ngo.id, false)).toEqual({ ok: true });
    expect(await isVerified(db, ngo.id)).toBe(false);
    expect(await setVerified(db, admin.id, "00000000-0000-0000-0000-000000000000", true)).toEqual({ ok: false, reason: "not_found" });
  });

  it("find people by name or email", async () => {
    expect(await findPeople(db, plain.id, "ngo")).toEqual({ ok: false, reason: "not_admin" });
    const found = await findPeople(db, admin.id, "ngo.example");
    expect(Array.isArray(found) && found.map((p) => p.name)).toEqual(["Clean Water NGO"]);
  });

  it("change settings, which apply at once; bad values and non-admins are refused", async () => {
    expect(await changeSetting(db, plain.id, "validated_min_people", 5)).toEqual({ ok: false, reason: "not_admin" });
    expect(await adminSettings(db, plain.id)).toEqual({ ok: false, reason: "not_admin" });
    expect(await changeSetting(db, admin.id, "validated_min_people", 0)).toMatchObject({ ok: false });
    expect(await changeSetting(db, admin.id, "related_min_score", 101)).toMatchObject({ ok: false });
    expect(await changeSetting(db, admin.id, "validated_min_people", 5)).toEqual({ ok: true });
    expect((await getSettings(db)).validated_min_people).toBe(5);
  });

  it("a changed threshold changes derived results at once (Validated), with no redeploy", async () => {
    const r = await createProblem(db, plain.id, { title: "Water tanker never comes", description: "The tanker skips our street every week.", whoExperiences: "Families", frequency: "weekly", impact: "high", tags: ["water"] });
    if (!r.ok) throw new Error("setup");
    await contribute(db, ngo.id, r.problem.id, { experience: "Same in our lane, every Tuesday." });
    expect((await getProblem(db, r.problem.id))?.validated).toBe(false); // 1 of 10 people
    await changeSetting(db, admin.id, "validated_min_people", 1);
    await changeSetting(db, admin.id, "validated_min_written", 1);
    expect((await getProblem(db, r.problem.id))?.validated).toBe(true);
  });
});
