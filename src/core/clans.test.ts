import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { ensureUser, type User } from "./users";
import {
  approveJoin,
  clanAvatarFile,
  clansOf,
  createClan,
  getClan,
  leaveClan,
  listClanDomains,
  listClans,
  rejectJoin,
  removeMember,
  requestToJoin,
  setClanAvatar,
} from "./clans";

let db: Db;
let close: () => Promise<void>;
let owner: User;
let arun: User;
let meena: User;

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  owner = await ensureUser(db, { authId: "test|priya", name: "Priya" });
  arun = await ensureUser(db, { authId: "test|arun", name: "Arun" });
  meena = await ensureUser(db, { authId: "test|meena", name: "Meena" });
});
afterEach(async () => {
  await close();
});

async function makeClan(name = "Bus Fixers", by: User = owner): Promise<string> {
  const result = await createClan(db, by.id, { name, description: "We fix the college bus timings problem." });
  if (!result.ok) throw new Error(`setup failed: ${JSON.stringify(result)}`);
  return result.clan.id;
}

describe("creating a Clan", () => {
  it("makes the creator its Owner and gives it a public page by slug", async () => {
    const result = await createClan(db, owner.id, {
      name: "  Bus  Fixers ",
      description: "We fix the college bus timings problem.",
      avatarUrl: "https://example.com/bus.png",
    });
    if (!result.ok) throw new Error("expected success");
    expect(result.clan).toMatchObject({ name: "Bus Fixers", slug: "bus-fixers", avatarUrl: "https://example.com/bus.png" });

    const clan = await getClan(db, "bus-fixers", owner.id);
    expect(clan?.owner).toMatchObject({ id: owner.id, name: "Priya" });
    expect(clan?.members).toEqual([]);
    expect(clan?.memberCount).toBe(1);
    expect(clan?.viewer).toBe("owner");
  });

  it("refuses a bad name, a long description or a non-http avatar, listing every error", async () => {
    const result = await createClan(db, owner.id, { name: "Ab", description: "x".repeat(1001), avatarUrl: "javascript:alert(1)" });
    expect(result).toEqual({
      ok: false,
      errors: {
        name: "Name needs at least 3 characters.",
        description: "Description can be at most 1000 characters.",
        avatarUrl: "Avatar must be an https image link.",
      },
    });
  });

  it("refuses a name another Clan already uses, ignoring case, spacing and punctuation", async () => {
    await makeClan("Bus Fixers");
    for (const name of ["bus   fixers", "Bus-Fixers!"]) {
      const result = await createClan(db, arun.id, { name, description: "" });
      expect(result).toEqual({ ok: false, errors: { name: "A Clan with this or a very similar name already exists." } });
    }
  });

  it("refuses a name whose page would clash with the create page", async () => {
    expect(await createClan(db, owner.id, { name: "New" })).toEqual({
      ok: false,
      errors: { name: "That name is reserved. Please pick another." },
    });
  });
});

describe("joining a Clan", () => {
  it("starts as a request the Owner approves, which makes the person a Member", async () => {
    const clanId = await makeClan();
    expect(await requestToJoin(db, arun.id, clanId)).toEqual({ ok: true });
    expect((await getClan(db, "bus-fixers", arun.id))?.viewer).toBe("pending");

    const asOwner = await getClan(db, "bus-fixers", owner.id);
    expect(asOwner?.pending.map((p) => p.name)).toEqual(["Arun"]);

    expect(await approveJoin(db, owner.id, clanId, arun.id)).toEqual({ ok: true });
    const after = await getClan(db, "bus-fixers", arun.id);
    expect(after?.viewer).toBe("member");
    expect(after?.members.map((m) => m.name)).toEqual(["Arun"]);
    expect(after?.memberCount).toBe(2);
    expect(after?.pending).toEqual([]); // only the Owner sees requests
  });

  it("can be rejected by the Owner, after which the person can ask again", async () => {
    const clanId = await makeClan();
    await requestToJoin(db, arun.id, clanId);
    expect(await rejectJoin(db, owner.id, clanId, arun.id)).toEqual({ ok: true });
    expect((await getClan(db, "bus-fixers", arun.id))?.viewer).toBeNull();
    expect(await requestToJoin(db, arun.id, clanId)).toEqual({ ok: true });
  });

  it("is refused for the Owner, for someone already in or waiting, and for an unknown Clan", async () => {
    const clanId = await makeClan();
    expect(await requestToJoin(db, owner.id, clanId)).toEqual({ ok: false, reason: "already_in" });
    await requestToJoin(db, arun.id, clanId);
    expect(await requestToJoin(db, arun.id, clanId)).toEqual({ ok: false, reason: "already_requested" });
    await approveJoin(db, owner.id, clanId, arun.id);
    expect(await requestToJoin(db, arun.id, clanId)).toEqual({ ok: false, reason: "already_in" });
    expect(await requestToJoin(db, meena.id, "00000000-0000-4000-8000-000000000000")).toEqual({
      ok: false,
      reason: "not_found",
    });
  });
});

describe("Owner-only actions", () => {
  it("let only the Owner approve, reject or remove", async () => {
    const clanId = await makeClan();
    await requestToJoin(db, arun.id, clanId);
    await requestToJoin(db, meena.id, clanId);
    await approveJoin(db, owner.id, clanId, arun.id);

    // Arun is a Member, not the Owner.
    expect(await approveJoin(db, arun.id, clanId, meena.id)).toEqual({ ok: false, reason: "not_owner" });
    expect(await rejectJoin(db, arun.id, clanId, meena.id)).toEqual({ ok: false, reason: "not_owner" });
    expect(await removeMember(db, arun.id, clanId, owner.id)).toEqual({ ok: false, reason: "not_owner" });
    expect((await getClan(db, "bus-fixers", owner.id))?.pending.map((p) => p.name)).toEqual(["Meena"]);

    expect(await removeMember(db, owner.id, clanId, arun.id)).toEqual({ ok: true });
    expect((await getClan(db, "bus-fixers", arun.id))?.viewer).toBeNull();
  });

  it("cannot remove the Owner, approve someone who never asked, or act on an unknown Clan", async () => {
    const clanId = await makeClan();
    expect(await removeMember(db, owner.id, clanId, owner.id)).toEqual({ ok: false, reason: "not_found" });
    expect(await approveJoin(db, owner.id, clanId, meena.id)).toEqual({ ok: false, reason: "not_found" });
    expect(await approveJoin(db, owner.id, "not-a-uuid", meena.id)).toEqual({ ok: false, reason: "not_found" });
  });
});

describe("leaving a Clan", () => {
  it("lets a Member leave, but not the Owner", async () => {
    const clanId = await makeClan();
    await requestToJoin(db, arun.id, clanId);
    await approveJoin(db, owner.id, clanId, arun.id);

    expect(await leaveClan(db, arun.id, clanId)).toEqual({ ok: true });
    expect((await getClan(db, "bus-fixers", arun.id))?.viewer).toBeNull();
    expect(await leaveClan(db, arun.id, clanId)).toEqual({ ok: false, reason: "not_member" });
    expect(await leaveClan(db, owner.id, clanId)).toEqual({ ok: false, reason: "owner_cannot_leave" });
  });
});

describe("listing Clans", () => {
  it("lists all Clans with their member counts, and a person's own Clans", async () => {
    const fixers = await makeClan("Bus Fixers");
    await makeClan("Water Watchers", arun);
    await requestToJoin(db, meena.id, fixers);
    await approveJoin(db, owner.id, fixers, meena.id);

    expect((await listClans(db)).map((c) => [c.name, c.memberCount])).toEqual([
      ["Bus Fixers", 2],
      ["Water Watchers", 1],
    ]);
    expect((await clansOf(db, meena.id)).map((c) => [c.name, c.role])).toEqual([["Bus Fixers", "member"]]);
    expect((await clansOf(db, arun.id)).map((c) => [c.name, c.role])).toEqual([["Water Watchers", "owner"]]);
  });

  it("searches by any word in the name or description, whole-name matches first", async () => {
    await makeClan("Bus Fixers"); // description mentions "bus timings"
    await createClan(db, arun.id, { name: "Water Watchers", description: "Tanker schedules for our street." });
    await createClan(db, meena.id, { name: "Fix the Bus Stop", description: "Shelters and benches." });
    await createClan(db, owner.id, { name: "100% Volunteers", description: "Anything that needs hands." });

    const names = async (query: string) => (await listClans(db, { query })).map((c) => c.name);
    expect(await names("water")).toEqual(["Water Watchers"]);
    expect(await names("TANKER")).toEqual(["Water Watchers"]); // case-insensitive, matches the description
    expect(await names("bus fixers")).toEqual(["Bus Fixers", "Fix the Bus Stop"]); // either word; full name first
    expect(await names("submarine")).toEqual([]);
    expect(await names("100%")).toEqual(["100% Volunteers"]); // % is matched literally, not as a wildcard
    expect(await names("   ")).toHaveLength(4); // blank search lists everything
  });

  it("supports Top Clans, Trending Clans, and Domain search", async () => {
    const { createProblem } = await import("./problems");
    const { listRooms, openRoom, postMessage } = await import("./rooms");
    const { proposeSolution } = await import("./solutions");

    const alpha = await createClan(db, owner.id, { name: "Alpha Civics", domain: "Transport" });
    const beta = await createClan(db, arun.id, { name: "Beta Water", domain: "Water & Sanitation" });
    const gamma = await createClan(db, meena.id, { name: "Gamma Green", domain: "Environment" });
    if (!alpha.ok || !beta.ok || !gamma.ok) throw new Error("setup failed");

    // Add an extra member + problem room + solution to Beta Water so it becomes Top #1
    await requestToJoin(db, meena.id, beta.clan.id);
    await approveJoin(db, arun.id, beta.clan.id, meena.id);
    const prob = await createProblem(db, arun.id, {
      title: "Broken water pipeline in Block C",
      description: "Water leaks continuously onto the lane for days.",
      whoExperiences: "Residents",
      frequency: "daily",
      impact: "high",
      tags: ["water", "pipelines"],
    });
    if (!prob.ok) throw new Error("problem setup failed");
    await openRoom(db, arun.id, beta.clan.id, prob.problem.id);
    await proposeSolution(db, arun.id, prob.problem.id, { clanId: beta.clan.id, body: "Replaced valve and notified municipality." });

    // Add lively chat messages in Gamma Green's General room so it moves up Trending Clans
    const gammaView = await getClan(db, "gamma-green", meena.id);
    expect(gammaView?.domain).toBe("Environment");
    const gammaRooms = await listRooms(db, meena.id, gamma.clan.id);
    for (let i = 0; i < 15; i++) await postMessage(db, meena.id, gammaRooms![0].id, `Update message ${i}`);

    const topNames = (await listClans(db, { sort: "top" })).map((c) => c.name);
    expect(topNames[0]).toBe("Beta Water");

    const trendingNames = (await listClans(db, { sort: "trending" })).map((c) => c.name);
    expect(trendingNames[0]).toBe("Gamma Green");

    // Domain search filters by Clan domain and worked-on problem tags
    expect((await listClans(db, { domain: "Transport" })).map((c) => c.name)).toEqual(["Alpha Civics"]);
    expect((await listClans(db, { domain: "pipelines" })).map((c) => c.name)).toEqual(["Beta Water"]);

    const domains = await listClanDomains(db);
    expect(domains).toEqual(expect.arrayContaining(["Transport", "Water & Sanitation", "Environment"]));
  });
});

describe("Clan avatar upload", () => {
  it("lets only the Owner set an image avatar, within the size limit, and hands back the old one", async () => {
    const owner = await ensureUser(db, { authId: "test|avatar-owner", name: "Avatar Owner" });
    const other = await ensureUser(db, { authId: "test|avatar-other", name: "Someone Else" });
    const created = await createClan(db, owner.id, { name: "Picture Clan" });
    if (!created.ok) throw new Error("setup");
    const id = created.clan.id;
    const png = { contentType: "image/png", size: 1000, storageKey: "clans/a.png" };

    expect(await setClanAvatar(db, other.id, id, png)).toEqual({ ok: false, reason: "not_owner" });
    expect(await setClanAvatar(db, owner.id, id, { ...png, contentType: "application/pdf" })).toEqual({ ok: false, reason: "type" });
    expect(await setClanAvatar(db, owner.id, id, { ...png, size: 3 * 1024 * 1024 })).toEqual({ ok: false, reason: "size" });
    expect(await setClanAvatar(db, owner.id, id, png)).toEqual({ ok: true, previousKey: null });
    expect(await setClanAvatar(db, owner.id, id, { ...png, storageKey: "clans/b.png" })).toEqual({ ok: true, previousKey: "clans/a.png" });

    const clan = await getClan(db, created.clan.slug, null);
    expect(clan?.avatarUrl).toMatch(/^\/clans\/picture-clan\/avatar\?v=\d+$/);
    expect(await clanAvatarFile(db, created.clan.slug)).toBe("clans/b.png");
  });
});
