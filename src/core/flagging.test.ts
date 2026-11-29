import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { setRoleByEmailOrId } from "./admin";
import { checkNewContent, ruleFlagger, type FlagProvider } from "./flagging";
import { listQueue } from "./moderation";
import { createProblem, getProblem } from "./problems";
import { ensureUser, type User } from "./users";

let db: Db;
let close: () => Promise<void>;
let admin: User;
let author: User;

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  admin = await ensureUser(db, { authId: "test|admin", name: "Team" });
  await setRoleByEmailOrId(db, admin.id, "admin");
  author = await ensureUser(db, { authId: "test|author", name: "Author" });
});
afterEach(async () => {
  await close();
});

async function post(description: string) {
  const r = await createProblem(db, author.id, { title: "Water tanker never comes", description, whoExperiences: "Families", frequency: "weekly", impact: "high", tags: ["water"] });
  if (!r.ok) throw new Error("setup");
  return r.problem.id;
}

describe("AI flagging", () => {
  it("flags suspicious content into the admin queue, marked as AI, and leaves it visible", async () => {
    const id = await post("Buy now!!! Click here https://a.example https://b.example https://c.example for free money");
    expect(await checkNewContent(db, ruleFlagger, "problem", id, "Buy now!!! Click here https://a.example https://b.example https://c.example for free money")).toBe(true);
    const queue = await listQueue(db, admin.id);
    expect(queue).toMatchObject([{ source: "ai", reporter: null, reason: expect.stringContaining("AI check:") }]);
    expect(await getProblem(db, id)).not.toBeNull(); // nothing removed automatically
  });

  it("lets normal content through", async () => {
    const text = "The municipal tanker is booked for Tuesday but comes on Friday, so we buy cans.";
    const id = await post(text);
    expect(await checkNewContent(db, ruleFlagger, "problem", id, text)).toBe(false);
    expect(await listQueue(db, admin.id)).toEqual([]);
  });

  it("works with any provider behind the interface (a stand-in for the AI service)", async () => {
    const standIn: FlagProvider = { name: "stand-in", check: async (t) => ({ flagged: t.includes("scam"), reason: "Mentions a scam." }) };
    const id = await post("Someone is running a scam with fake tanker bookings here.");
    expect(await checkNewContent(db, standIn, "problem", id, "scam")).toBe(true);
    expect((await listQueue(db, admin.id))?.[0].reason).toBe("AI check: Mentions a scam.");
  });

  it("built-in rules catch shouting, repeated characters and abuse", async () => {
    for (const text of ["THIS IS TERRIBLE AND NOBODY CARES AT ALL", "nooooooooooooooo", "you are an idiot"]) {
      expect((await ruleFlagger.check(text)).flagged).toBe(true);
    }
  });
});
