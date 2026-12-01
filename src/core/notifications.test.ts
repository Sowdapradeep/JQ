import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { approveJoin, createClan, requestToJoin } from "./clans";
import { addComment } from "./comments";
import { contribute, withdrawContribution } from "./contributions";
import { changeSetting, setRoleByEmailOrId } from "./admin";
import {
  listNotifications,
  markAllRead,
  markRead,
  notificationPreferences,
  notify,
  openNotification,
  setNotificationPreference,
  unreadCount,
} from "./notifications";
import { createProblem } from "./problems";
import { proposeSolution, starSolution } from "./solutions";
import { ensureUser, type User } from "./users";

let db: Db;
let close: () => Promise<void>;
let priya: User;
let arun: User;
let meena: User;
let problemId: string;

const texts = async (user: User) => (await listNotifications(db, user.id)).map((n) => n.text);

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  priya = await ensureUser(db, { authId: "test|priya", name: "Priya" });
  arun = await ensureUser(db, { authId: "test|arun", name: "Arun" });
  meena = await ensureUser(db, { authId: "test|meena", name: "Meena" });
  const r = await createProblem(db, priya.id, {
    title: "Water tanker never comes",
    description: "The tanker is booked for Tuesday but comes on Friday every week.",
    whoExperiences: "Families",
    frequency: "weekly",
    impact: "high",
    tags: ["water"],
  });
  if (!r.ok) throw new Error("setup");
  problemId = r.problem.id;
});
afterEach(async () => {
  await close();
});

describe("notifications are created for the right person", () => {
  it("comment on my Problem; never for my own comment", async () => {
    await addComment(db, arun.id, problemId, "Which street is this?");
    await addComment(db, priya.id, problemId, "Gandhi Road.");
    expect(await texts(priya)).toEqual(["Arun commented on “Water tanker never comes”"]);
    expect(await texts(arun)).toEqual([]);
  });

  it("join request to the Owner, approval to the requester", async () => {
    const clan = await createClan(db, priya.id, { name: "Tanker Watch" });
    if (!clan.ok) throw new Error("setup");
    await requestToJoin(db, arun.id, clan.clan.id);
    expect(await texts(priya)).toEqual(["Arun asks to join Tanker Watch"]);
    await approveJoin(db, priya.id, clan.clan.id, arun.id);
    expect(await texts(arun)).toEqual(["You're now a member of Tanker Watch"]);
  });

  it("new Solution to everyone who faces the Problem, star to the Solution's author", async () => {
    await contribute(db, meena.id, problemId, {});
    const s = await proposeSolution(db, arun.id, problemId, { body: "We set up a WhatsApp group with the tanker driver and it comes on time now." });
    if (!s.ok) throw new Error("setup");
    expect(await texts(meena)).toEqual(["Arun proposed a fix for “Water tanker never comes”. Try it, and star it if it works for you."]);
    // The author doesn't face their own Problem, so gets no solution notice (only "Meena faces your problem too").
    expect((await texts(priya)).filter((t) => t.includes("proposed a fix"))).toEqual([]);

    await starSolution(db, meena.id, s.solutionId);
    await starSolution(db, meena.id, s.solutionId); // starring twice notifies once
    expect(await texts(arun)).toEqual(["Meena starred your solution to “Water tanker never comes”"]);
  });

  it("someone who faces the Problem after a fix exists is invited to try it, once; the fix's author is not", async () => {
    const s = await proposeSolution(db, arun.id, problemId, { body: "We set up a WhatsApp group with the tanker driver and it comes on time now." });
    if (!s.ok) throw new Error("setup");
    await contribute(db, meena.id, problemId, {});
    expect(await texts(meena)).toEqual(["There is a fix for “Water tanker never comes”, a problem you face. Try it, and star it if it works for you."]);
    await contribute(db, meena.id, problemId, { experience: "Same on our street, it came on Saturday." }); // editing is not new
    expect(await texts(meena)).toHaveLength(1);
    await contribute(db, arun.id, problemId, {}); // only their own fix exists
    expect((await texts(arun)).filter((t) => t.includes("Try"))).toEqual([]);
  });
});

describe("reading and preferences", () => {
  it("counts unread, marks one or all read, only your own", async () => {
    await notify(db, priya.id, { type: "problem_comment", text: "One", href: "/" });
    await notify(db, priya.id, { type: "problem_comment", text: "Two", href: "/" });
    expect(await unreadCount(db, priya.id)).toBe(2);
    const [newest] = await listNotifications(db, priya.id);
    await markRead(db, arun.id, newest.id); // not Arun's: nothing happens
    expect(await unreadCount(db, priya.id)).toBe(2);
    await markRead(db, priya.id, newest.id);
    expect(await unreadCount(db, priya.id)).toBe(1);
    await markAllRead(db, priya.id);
    expect(await unreadCount(db, priya.id)).toBe(0);
  });

  it("opening a notification from the list marks it read and gives its link; never someone else's", async () => {
    await notify(db, priya.id, { type: "problem_comment", text: "Open me", href: "/problems/x" });
    const [n] = await listNotifications(db, priya.id);
    expect(await openNotification(db, arun.id, n.id)).toBeNull();
    expect(await unreadCount(db, priya.id)).toBe(1);
    expect(await openNotification(db, priya.id, n.id)).toBe("/problems/x");
    expect(await unreadCount(db, priya.id)).toBe(0);
    expect(await openNotification(db, priya.id, "nope")).toBeNull();
  });

  it("a type switched off is not created; switching it back on works", async () => {
    expect(await setNotificationPreference(db, priya.id, "problem_comment", false)).toBe(true);
    expect((await notificationPreferences(db, priya.id)).problem_comment).toBe(false);
    await addComment(db, arun.id, problemId, "Muted?");
    expect(await texts(priya)).toEqual([]);
    await setNotificationPreference(db, priya.id, "problem_comment", true);
    await addComment(db, arun.id, problemId, "Now?");
    expect(await texts(priya)).toEqual(["Arun commented on “Water tanker never comes”"]);
    expect(await setNotificationPreference(db, priya.id, "made_up", false)).toBe(false);
  });
});

describe("support for my problem", () => {
  it("someone facing my Problem tells me once; undo and redo doesn't repeat it; never for myself", async () => {
    await contribute(db, arun.id, problemId, { experience: null });
    expect(await texts(priya)).toContain("Arun faces your problem too: “Water tanker never comes”");
    await withdrawContribution(db, arun.id, problemId);
    await contribute(db, arun.id, problemId, { experience: "Same in our lane." });
    expect((await texts(priya)).filter((t) => t.startsWith("Arun faces"))).toHaveLength(1);
    expect(await contribute(db, priya.id, problemId, { experience: null })).toMatchObject({ ok: false });
    expect(await texts(priya)).not.toContain("Priya faces your problem too: “Water tanker never comes”");
  });

  it("tells me once when my Problem becomes Validated", async () => {
    const admin = await ensureUser(db, { authId: "test|admin", name: "Admin", email: "admin@example.com" });
    await setRoleByEmailOrId(db, admin.id, "admin");
    await changeSetting(db, admin.id, "validated_min_people", 2);
    await changeSetting(db, admin.id, "validated_min_written", 1);
    await contribute(db, arun.id, problemId, { experience: "Every Tuesday, never on time." });
    expect((await texts(priya)).some((t) => t.startsWith("Your problem is now Validated"))).toBe(false); // 1 of 2 people
    await contribute(db, meena.id, problemId, { experience: null });
    const validated = (await texts(priya)).filter((t) => t.startsWith("Your problem is now Validated"));
    expect(validated).toEqual(["Your problem is now Validated: “Water tanker never comes”. Clans can start working on it."]);
    // Dropping below and coming back doesn't announce it again.
    await withdrawContribution(db, meena.id, problemId);
    await contribute(db, meena.id, problemId, { experience: null });
    expect((await texts(priya)).filter((t) => t.startsWith("Your problem is now Validated"))).toHaveLength(1);
  });

  it("can be switched off like any other type", async () => {
    await setNotificationPreference(db, priya.id, "problem_faced", false);
    await contribute(db, arun.id, problemId, { experience: null });
    expect(await texts(priya)).toEqual([]);
  });
});
