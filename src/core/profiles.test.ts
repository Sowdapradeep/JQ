import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { ensureUser, getUserByAuthId, type User } from "./users";
import { getProfilePicks, isUsernameAvailable, listPickOptions, savePicks, saveProfile, setUserAvatar, userAvatarFile } from "./profiles";

let db: Db;
let close: () => Promise<void>;
let priya: User;

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  priya = await ensureUser(db, { authId: "test|priya", name: "Priya" });
});
afterEach(async () => {
  await close();
});

describe("skills and interests", () => {
  it("come from fixed lists in the database", async () => {
    const options = await listPickOptions(db);
    expect(options.skills.length).toBeGreaterThanOrEqual(10);
    expect(options.interests.length).toBeGreaterThanOrEqual(10);
    expect(options.skills.map((s) => s.name)).toContain("Web development");
    expect(options.interests.map((i) => i.name)).toContain("Transport");
  });

  it("are empty for a new member, who has not finished onboarding yet", async () => {
    expect(await getProfilePicks(db, priya.id)).toEqual({ skills: [], interests: [] });
    const fresh = await getUserByAuthId(db, "test|priya");
    expect(fresh?.onboardingComplete).toBe(false);
    expect(fresh?.onboardedAt).toBeNull();
  });

  it("are saved by onboarding, which is then complete, and can be changed later", async () => {
    const { skills, interests } = await listPickOptions(db);
    const result = await savePicks(db, priya.id, { skillIds: [skills[0].id, skills[1].id], interestIds: [interests[0].id] });
    expect(result).toEqual({ ok: true });

    const picks = await getProfilePicks(db, priya.id);
    expect((await getUserByAuthId(db, "test|priya"))?.onboardingComplete).toBe(true);
    expect((await getUserByAuthId(db, "test|priya"))?.onboardedAt).not.toBeNull();
    expect(picks.skills.map((s) => s.name)).toEqual([skills[0].name, skills[1].name]);
    expect(picks.interests.map((i) => i.name)).toEqual([interests[0].name]);

    await savePicks(db, priya.id, { skillIds: [skills[2].id], interestIds: [interests[1].id, interests[2].id] });
    const changed = await getProfilePicks(db, priya.id);
    expect(changed.skills.map((s) => s.name)).toEqual([skills[2].name]);
    expect(changed.interests.map((i) => i.name)).toEqual([interests[1].name, interests[2].name]);
  });

  it("need at least one of each, at most ten, and only ids from the lists", async () => {
    const { skills, interests } = await listPickOptions(db);
    expect(await savePicks(db, priya.id, { skillIds: [], interestIds: [interests[0].id] })).toEqual({
      ok: false,
      errors: { skills: "Pick at least one skill." },
    });
    expect(await savePicks(db, priya.id, { skillIds: [skills[0].id], interestIds: [] })).toEqual({
      ok: false,
      errors: { interests: "Pick at least one interest." },
    });
    expect(await savePicks(db, priya.id, { skillIds: skills.slice(0, 11).map((s) => s.id), interestIds: [interests[0].id] })).toEqual({
      ok: false,
      errors: { skills: "Pick at most 10 skills." },
    });
    expect(await savePicks(db, priya.id, { skillIds: ["00000000-0000-4000-8000-000000000000"], interestIds: [interests[0].id] })).toEqual({
      ok: false,
      errors: { skills: "Choose skills from the list." },
    });
    expect((await getUserByAuthId(db, "test|priya"))?.onboardedAt).toBeNull(); // nothing was saved
  });
});

describe("full onboarding and profile", () => {
  it("requires all mandatory onboarding fields and marks onboardingComplete=true on success", async () => {
    const { skills, interests } = await listPickOptions(db);
    const bad = await saveProfile(db, priya.id, {
      name: "",
      username: "x",
      phoneNumber: "123",
      email: "bad-email",
      address: "no",
      city: "",
      country: "",
      profession: "",
      skillIds: [],
      interestIds: [],
      languages: [],
    });
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(Object.keys(bad.errors)).toEqual(
        expect.arrayContaining([
          "name",
          "username",
          "phoneNumber",
          "email",
          "address",
          "city",
          "country",
          "profession",
          "skills",
          "interests",
          "languages",
        ]),
      );
    }

    const ok = await saveProfile(db, priya.id, {
      name: "Priya Raman",
      username: "@Priya_Raman",
      phoneNumber: "+91 98765 43210",
      email: "PRIYA@example.com",
      address: "42 Anna Salai",
      city: "Chennai",
      country: "India",
      profession: "Software Engineer",
      skillIds: [skills[0].id],
      interestIds: [interests[0].id],
      languages: ["English", "Tamil", "english"],
    });
    expect(ok).toEqual({ ok: true });

    const saved = await getUserByAuthId(db, "test|priya");
    expect(saved).toMatchObject({
      name: "Priya Raman",
      username: "priya_raman",
      phoneNumber: "+91 98765 43210",
      email: "priya@example.com",
      address: "42 Anna Salai",
      city: "Chennai",
      country: "India",
      profession: "Software Engineer",
      languages: ["English", "Tamil"],
      onboardingComplete: true,
    });
    expect(saved?.onboardedAt).not.toBeNull();
  });

  it("enforces unique @username across users and saves optional profile fields", async () => {
    const { skills, interests } = await listPickOptions(db);
    const arun = await ensureUser(db, { authId: "test|arun", name: "Arun" });

    await saveProfile(db, priya.id, {
      name: "Priya Raman",
      username: "priya_dev",
      phoneNumber: "+91 98765 43210",
      email: "priya@example.com",
      address: "42 Anna Salai",
      city: "Chennai",
      country: "India",
      profession: "Software Engineer",
      skillIds: [skills[0].id],
      interestIds: [interests[0].id],
      languages: ["English"],
      phoneNumberAlt: "+91 98765 00000",
      dateOfBirth: "1995-04-12",
      avatarUrl: "/avatars/preset-ember.svg",
      organization: "Open Civic Lab",
      yearsOfExperience: 5,
      pastWorkExperience: [{ role: "Engineer", company: "Acme", duration: "2020-2024" }],
      workedOnProjects: [{ title: "Water Map", description: "Community outage map", link: "https://example.com/water" }],
      education: [{ degree: "B.E. CS", institution: "Anna University", year: "2017" }],
      githubUrl: "https://github.com/priya",
      linkedinUrl: "https://linkedin.com/in/priya",
      portfolioUrl: "https://priya.dev",
    });

    expect(await isUsernameAvailable(db, "priya_dev", arun.id)).toBe(false);
    expect(await isUsernameAvailable(db, "priya_dev", priya.id)).toBe(true);

    const dup = await saveProfile(db, arun.id, {
      name: "Arun Kumar",
      username: "PRIYA_DEV",
      phoneNumber: "+91 98765 11111",
      email: "arun@example.com",
      address: "10 MG Road",
      city: "Bengaluru",
      country: "India",
      profession: "Designer",
      skillIds: [skills[0].id],
      interestIds: [interests[0].id],
      languages: ["English"],
    });
    expect(dup).toEqual({
      ok: false,
      errors: { username: "Username @priya_dev is already taken. Try another." },
    });

    const saved = await getUserByAuthId(db, "test|priya");
    expect(saved).toMatchObject({
      phoneNumberAlt: "+91 98765 00000",
      dateOfBirth: "1995-04-12",
      avatarUrl: "/avatars/preset-ember.svg",
      organization: "Open Civic Lab",
      yearsOfExperience: 5,
      pastWorkExperience: [{ role: "Engineer", company: "Acme", duration: "2020-2024" }],
      workedOnProjects: [{ title: "Water Map", description: "Community outage map", link: "https://example.com/water" }],
      education: [{ degree: "B.E. CS", institution: "Anna University", year: "2017" }],
      githubUrl: "https://github.com/priya",
      linkedinUrl: "https://linkedin.com/in/priya",
      portfolioUrl: "https://priya.dev",
    });
  });

  it("stores and replaces an uploaded user avatar key", async () => {
    const first = await setUserAvatar(db, priya.id, {
      contentType: "image/png",
      size: 1024,
      storageKey: `users/${priya.id}/avatar-1111.png`,
    });
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.previousKey).toBeNull();
      expect(first.avatarUrl).toContain(`/people/${priya.id}/avatar?v=`);
    }
    expect(await userAvatarFile(db, priya.id)).toBe(`users/${priya.id}/avatar-1111.png`);

    const second = await setUserAvatar(db, priya.id, {
      contentType: "image/jpeg",
      size: 2048,
      storageKey: `users/${priya.id}/avatar-2222.jpg`,
    });
    expect(second.ok).toBe(true);
    if (second.ok) expect(second.previousKey).toBe(`users/${priya.id}/avatar-1111.png`);
  });

  it("allows custom otherInterests text to satisfy the Interested Problem Domains requirement", async () => {
    const { skills } = await listPickOptions(db);
    const result = await saveProfile(db, priya.id, {
      name: "Priya Raman",
      username: "priya_other",
      phoneNumber: "+91 98765 43210",
      email: "priya.other@example.com",
      address: "42 Anna Salai",
      city: "Chennai",
      country: "India",
      profession: "Urban Researcher",
      skillIds: [skills[0].id],
      interestIds: [],
      otherInterests: "Urban stormwater drainage and neighborhood heat islands",
      languages: ["English"],
    });
    expect(result).toEqual({ ok: true });
    const saved = await getUserByAuthId(db, "test|priya");
    expect(saved?.otherInterests).toBe("Urban stormwater drainage and neighborhood heat islands");
    expect(saved?.onboardingComplete).toBe(true);
  });
});
