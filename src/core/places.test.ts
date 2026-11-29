import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { ensureUser, type User } from "./users";
import { createProblem, getProblem, updateProblem, type ProblemInput } from "./problems";
import { contribute } from "./contributions";
import { getEarthProblems } from "./universe";
import { COUNTRIES, PLACES, checkLocation, findCountry, locationLabel, toLocation } from "./places";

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
