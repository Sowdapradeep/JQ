import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { ensureUser, type User } from "./users";
import { createProblem, getProblem, listLatestProblems, listValidatedProblems, updateProblem, type ProblemInput } from "./problems";
import { listTrendingProblems } from "./trending";
import { changeSetting, setRoleByEmailOrId } from "./admin";
import { contribute } from "./contributions";
import { getEarthProblems } from "./universe";
import { COUNTRIES, PLACES, checkLocation, findCountry, locationLabel, parseArea, toLocation } from "./places";

let db: Db;
let close: () => Promise<void>;
let priya: User;
let arun: User;

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  priya = await ensureUser(db, { authId: "test|priya", name: "Priya" });
  arun = await ensureUser(db, { authId: "test|arun", name: "Arun" });
});
afterEach(async () => {
  await close();
});

const base: ProblemInput = {
  title: "Water tanker never comes",
  description: "The tanker skips our street every week and families buy cans.",
  whoExperiences: "Families",
  frequency: "weekly",
  impact: "high",
  tags: ["water"],
};

describe("the place lists", () => {
  it("have unique codes, and every place belongs to a listed country", () => {
    expect(new Set(COUNTRIES.map((c) => c.code)).size).toBe(COUNTRIES.length);
    expect(new Set(COUNTRIES.map((c) => c.num)).size).toBe(COUNTRIES.length);
    expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length);
    for (const p of PLACES) expect(findCountry(p.country), p.id).not.toBeNull();
  });

  it("label a location the way people read it", () => {
    expect(locationLabel(toLocation("everywhere", null, null))).toBe("Everywhere");
    expect(locationLabel(toLocation("country", "IN", null))).toBe("India");
    expect(locationLabel(toLocation("place", "IN", "chennai"))).toBe("Chennai, India");
    // A code that is no longer listed falls back to everywhere instead of breaking the page.
    expect(toLocation("place", "IN", "atlantis").reach).toBe("everywhere");
  });

  it("check what the form sends", () => {
    expect(checkLocation({})).toEqual({ ok: true, value: { reach: "everywhere", country: null, place: null } });
    expect(checkLocation({ reach: "country", country: "XX" })).toMatchObject({ ok: false });
    expect(checkLocation({ reach: "place", place: "" })).toMatchObject({ ok: false });
    expect(checkLocation({ reach: "moon" })).toMatchObject({ ok: false });
    // A place stores its own country, whatever country the form also sent.
    expect(checkLocation({ reach: "place", place: "nairobi", country: "IN" })).toEqual({
      ok: true,
      value: { reach: "place", country: "KE", place: "nairobi" },
    });
  });
});

describe("a Problem's location", () => {
  it("defaults to everywhere, and can be a country or a city", async () => {
    const plain = await createProblem(db, priya.id, base);
    expect(plain.ok && plain.problem.location.reach).toBe("everywhere");

    const country = await createProblem(db, priya.id, { ...base, title: "Ration card update is slow", reach: "country", country: "IN" });
    expect(country.ok && locationLabel(country.problem.location)).toBe("India");

    const city = await createProblem(db, priya.id, { ...base, title: "Lake is filling with sewage", reach: "place", place: "bengaluru" });
    expect(city.ok && locationLabel(city.problem.location)).toBe("Bengaluru, India");
  });

  it("is refused when the country or city is missing or unknown, with the other errors", async () => {
    const r = await createProblem(db, priya.id, { ...base, title: "", reach: "place", place: "atlantis" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.location).toMatch(/city/);
      expect(r.errors.title).toBeTruthy();
    }
  });

  it("can be changed by the author when editing", async () => {
    const r = await createProblem(db, priya.id, base);
    if (!r.ok) throw new Error("setup");
    await updateProblem(db, priya.id, r.problem.id, { ...base, reach: "country", country: "KE" });
    expect(locationLabel((await getProblem(db, r.problem.id))!.location)).toBe("Kenya");
  });
});

describe("the Earth view", () => {
  it("places each Problem where it happens, with its tags and how many face it", async () => {
    const city = await createProblem(db, priya.id, { ...base, reach: "place", place: "chennai", tags: ["water", "tankers"] });
    await createProblem(db, priya.id, { ...base, title: "Aadhaar address change rejected", reach: "country", country: "IN" });
    await createProblem(db, priya.id, { ...base, title: "Job scams on WhatsApp" });
    if (!city.ok) throw new Error("setup");
    await contribute(db, arun.id, city.problem.id, { experience: null });

    const earth = await getEarthProblems(db);
    const byTitle = new Map(earth.map((p) => [p.title, p]));
    expect(byTitle.get("Water tanker never comes")).toMatchObject({
      reach: "place",
      where: "Chennai, India",
      countryNum: "356",
      lat: 13.08,
      lng: 80.27,
      facingCount: 1,
      tags: ["tankers", "water"],
    });
    expect(byTitle.get("Aadhaar address change rejected")).toMatchObject({ reach: "country", where: "India", countryNum: "356", lat: 22 });
    expect(byTitle.get("Job scams on WhatsApp")).toMatchObject({ reach: "everywhere", where: "Everywhere", countryNum: null, lat: null });
  });
});

describe("filtering feeds by place", () => {
  const titles = (page: { problems: { title: string }[] }) => page.problems.map((p) => p.title).sort();

  it("reads ?in= values: city ids, country codes, and anything else as anywhere", () => {
    expect(parseArea("chennai")).toMatchObject({ kind: "place", place: { name: "Chennai" }, country: { code: "IN" } });
    expect(parseArea("Chennai")).toMatchObject({ kind: "place" });
    expect(parseArea("IN")).toMatchObject({ kind: "country", country: { name: "India" } });
    expect(parseArea("in")).toEqual({ kind: "anywhere" }); // lowercase is a place id, and "in" isn't one
    for (const v of ["", null, undefined, "atlantis", "ZZ", "<script>"]) expect(parseArea(v)).toEqual({ kind: "anywhere" });
  });

  it("a city shows its own problems and its country's; a country shows all of its own; anywhere shows all", async () => {
    await createProblem(db, priya.id, { ...base, title: "Chennai buses late", reach: "place", place: "chennai" });
    await createProblem(db, priya.id, { ...base, title: "Mumbai drains overflow", reach: "place", place: "mumbai" });
    await createProblem(db, priya.id, { ...base, title: "Aadhaar address rejected", reach: "country", country: "IN" });
    await createProblem(db, priya.id, { ...base, title: "Nairobi rents too high", reach: "place", place: "nairobi" });
    await createProblem(db, priya.id, { ...base, title: "Job scams on WhatsApp" }); // everywhere

    expect(titles(await listLatestProblems(db, { area: parseArea("chennai") }))).toEqual(["Aadhaar address rejected", "Chennai buses late"]);
    expect(titles(await listLatestProblems(db, { area: parseArea("IN") }))).toEqual(["Aadhaar address rejected", "Chennai buses late", "Mumbai drains overflow"]);
    expect(titles(await listLatestProblems(db, { area: parseArea("KE") }))).toEqual(["Nairobi rents too high"]);
    expect(await listLatestProblems(db, { area: parseArea("") })).toMatchObject({ problems: expect.any(Array) });
    expect((await listLatestProblems(db, { area: parseArea("") })).problems).toHaveLength(5);
  });

  it("works for Trending and Validated too", async () => {
    const a = await createProblem(db, priya.id, { ...base, title: "Chennai buses late", reach: "place", place: "chennai" });
    const b = await createProblem(db, priya.id, { ...base, title: "Nairobi rents too high", reach: "place", place: "nairobi" });
    if (!a.ok || !b.ok) throw new Error("setup");
    for (const id of [a.problem.id, b.problem.id]) await contribute(db, arun.id, id, { experience: "Happens to me every week." });
    expect((await listTrendingProblems(db, { area: parseArea("chennai") })).map((p) => p.title)).toEqual(["Chennai buses late"]);
    expect((await listTrendingProblems(db)).map((p) => p.title).sort()).toEqual(["Chennai buses late", "Nairobi rents too high"]);

    const admin = await ensureUser(db, { authId: "test|admin-area", name: "Admin", email: "area-admin@example.com" });
    await setRoleByEmailOrId(db, admin.id, "admin");
    await changeSetting(db, admin.id, "validated_min_people", 1);
    await changeSetting(db, admin.id, "validated_min_written", 1);
    expect(titles(await listValidatedProblems(db, { area: parseArea("KE") }))).toEqual(["Nairobi rents too high"]);
  });
});
