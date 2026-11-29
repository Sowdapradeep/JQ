import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { addPickOption, removePickOption, setRoleByEmailOrId, setVerified } from "./admin";
import { createClan } from "./clans";
import { followUser, solutionsByFollowed } from "./follows";
import { addInvite, listInvites, mayJoin, removeInvite } from "./invites";
import { createProblem } from "./problems";
import { listPickOptions } from "./profiles";
import { openRoom, problemsClanWorksOn } from "./rooms";
import { proposeSolution } from "./solutions";
import { addHuntFile, createPrecious, getHuntFile, HUNT_FILE_LIMIT, listHuntFiles } from "./treasure-hunt";
import { ensureUser, type User } from "./users";

let db: Db;
let close: () => Promise<void>;
let admin: User;
let priya: User;
let arun: User;

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  admin = await ensureUser(db, { authId: "test|admin", name: "Team", email: "team@x.example" });
  await setRoleByEmailOrId(db, admin.id, "admin");
  priya = await ensureUser(db, { authId: "test|priya", name: "Priya", email: "priya@x.example" });
  arun = await ensureUser(db, { authId: "test|arun", name: "Arun" });
});
afterEach(async () => {
  await close();
});

async function problem(author: User, title: string) {
  const r = await createProblem(db, author.id, { title, description: "It keeps happening in our area every week.", whoExperiences: "Residents", frequency: "weekly", impact: "high", tags: ["local"] });
  if (!r.ok) throw new Error("setup");
  return r.problem.id;
}

describe("private testing (invite-only)", () => {
  it("lets everyone in when not invite-only; otherwise only invited emails and admins", async () => {
    expect(await mayJoin(db, "stranger@x.example", false)).toBe(true);
    expect(await mayJoin(db, "stranger@x.example", true)).toBe(false);
    expect(await mayJoin(db, null, true)).toBe(false);
    expect(await mayJoin(db, "team@x.example", true)).toBe(true); // admin

    expect(await addInvite(db, priya.id, "friend@x.example")).toEqual({ ok: false, reason: "not_admin" });
    expect(await addInvite(db, admin.id, "not an email")).toEqual({ ok: false, reason: "bad_email" });
    expect(await addInvite(db, admin.id, " Friend@X.example ")).toEqual({ ok: true });
    expect(await mayJoin(db, "friend@x.example", true)).toBe(true);
    expect(await listInvites(db, admin.id)).toEqual(["friend@x.example"]);
    await removeInvite(db, admin.id, "friend@x.example");
    expect(await mayJoin(db, "friend@x.example", true)).toBe(false);
  });
});

describe("admin-editable skills and interests", () => {
  it("admins add and remove options; others can't", async () => {
    expect(await addPickOption(db, priya.id, "skill", "Plumbing")).toEqual({ ok: false, reason: "not_admin" });
    expect(await addPickOption(db, admin.id, "skill", "x")).toEqual({ ok: false, reason: "bad_name" });
    expect(await addPickOption(db, admin.id, "skill", "  Plumbing ")).toEqual({ ok: true });
    let options = await listPickOptions(db);
    const plumbing = options.skills.find((s) => s.name === "Plumbing");
    expect(plumbing).toBeDefined();
    expect(options.skills.at(-1)?.name).toBe("Plumbing"); // added at the end
    expect(await removePickOption(db, admin.id, "skill", plumbing!.id)).toEqual({ ok: true });
    options = await listPickOptions(db);
    expect(options.skills.some((s) => s.name === "Plumbing")).toBe(false);
  });
});

describe("a Clan's public page", () => {
  it("lists the Problems the Clan has opened Rooms for", async () => {
    const clan = await createClan(db, priya.id, { name: "Fixers" });
    if (!clan.ok) throw new Error("setup");
    const taken = await problem(arun, "Potholes on the main road");
    await problem(arun, "Untouched problem");
    const opened = await openRoom(db, priya.id, clan.clan.id, taken);
    expect(opened.ok).toBe(true);
    expect((await problemsClanWorksOn(db, clan.clan.id)).map((p) => p.title)).toEqual(["Potholes on the main road"]);
  });
});

describe("following people", () => {
  it("brings their Solutions into my feed", async () => {
    const id = await problem(arun, "Streetlights off");
    await proposeSolution(db, priya.id, id, { body: "We filed a ward complaint with photos; it was fixed in a week." });
    expect(await solutionsByFollowed(db, arun.id)).toEqual([]);
    await followUser(db, arun.id, priya.id);
    expect((await solutionsByFollowed(db, arun.id)).map((s) => [s.author.name, s.problemTitle])).toEqual([["Priya", "Streetlights off"]]);
  });
});

describe("Precious Problem files", () => {
  it("only the poster attaches, up to the limit; files list and download", async () => {
    await setVerified(db, admin.id, priya.id, true);
    const hunt = await createPrecious(db, priya.id, { title: "Map broken streetlights", description: "Walk the ward and map every broken light.", rewardAmount: 500, rewardCurrency: "INR" });
    if (!hunt.ok || !("id" in hunt)) throw new Error("setup");
    const file = (n: number) => ({ name: `brief-${n}.pdf`, contentType: "application/pdf", size: 1000, storageKey: `k${n}` });
    expect(await addHuntFile(db, arun.id, hunt.id, file(0))).toEqual({ ok: false, reason: "not_poster" });
    for (let n = 0; n < HUNT_FILE_LIMIT; n++) expect(await addHuntFile(db, priya.id, hunt.id, file(n))).toEqual({ ok: true });
    expect(await addHuntFile(db, priya.id, hunt.id, file(99))).toEqual({ ok: false, reason: "limit" });
    const files = await listHuntFiles(db, hunt.id);
    expect(files).toHaveLength(HUNT_FILE_LIMIT);
    expect((await getHuntFile(db, hunt.id, files[0].id))?.storageKey).toBe("k0");
  });
});
