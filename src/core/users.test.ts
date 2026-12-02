import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { ensureUser, getUserByAuthId } from "./users";

let db: Db;
let close: () => Promise<void>;

beforeEach(async () => {
  ({ db, close } = await createTestDb());
});
afterEach(async () => {
  await close();
});

describe("ensureUser (called on every sign-in)", () => {
  it("creates a user on first sign-in", async () => {
    const user = await ensureUser(db, {
      authId: "google|priya",
      name: "Priya Raman",
      email: "priya@example.com",
      avatarUrl: "https://img.example.com/priya.png",
    });

    expect(user.name).toBe("Priya Raman");
    expect(user.avatarUrl).toBe("https://img.example.com/priya.png");
    expect(await getUserByAuthId(db, "google|priya")).toMatchObject({
      id: user.id,
      name: "Priya Raman",
      email: "priya@example.com",
    });
  });

  it("signing in again keeps the same user and refreshes name and avatar", async () => {
    const first = await ensureUser(db, { authId: "github|42", name: "old name" });

    const second = await ensureUser(db, {
      authId: "github|42",
      name: "New Name",
      avatarUrl: "https://img.example.com/new.png",
    });

    expect(second.id).toBe(first.id);
    expect(await getUserByAuthId(db, "github|42")).toMatchObject({
      id: first.id,
      name: "New Name",
      avatarUrl: "https://img.example.com/new.png",
    });
  });

  it("returns nothing for someone who never signed in", async () => {
    expect(await getUserByAuthId(db, "nobody")).toBeNull();
  });

  it("keeps customized name, email and avatar once onboardingComplete is true", async () => {
    const { eq } = await import("drizzle-orm");
    const { schema } = await import("./db");
    const first = await ensureUser(db, { authId: "google|custom", name: "Provider Name", email: "old@example.com" });
    await db
      .update(schema.users)
      .set({ name: "Custom Name", email: "custom@example.com", avatarUrl: "/avatars/preset-ember.svg", onboardingComplete: true })
      .where(eq(schema.users.id, first.id));

    const relogin = await ensureUser(db, { authId: "google|custom", name: "Provider Name", email: "new@example.com", avatarUrl: null });
    expect(relogin.name).toBe("Custom Name");
    expect(relogin.email).toBe("custom@example.com");
    expect(relogin.avatarUrl).toBe("/avatars/preset-ember.svg");
  });
});
