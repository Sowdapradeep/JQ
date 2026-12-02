import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { addComment } from "./comments";
import { contribute } from "./contributions";
import { schema, type Db } from "./db";
import { enrichProblemsForFeed } from "./feed";
import { createProblem } from "./problems";
import { createTestDb } from "./testing/test-db";
import { ensureUser, type User } from "./users";

let db: Db;
let close: () => Promise<void>;
let priya: User;
let arjun: User;

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  priya = await ensureUser(db, { authId: "test|priya", name: "Priya" });
  arjun = await ensureUser(db, { authId: "test|arjun", name: "Arjun" });
  await db
    .update(schema.users)
    .set({ username: "priya_ux", profession: "Product Designer", city: "Chennai", country: "IN" })
    .where(eq(schema.users.id, priya.id));
});

afterEach(async () => {
  await close();
});

describe("enrichProblemsForFeed", () => {
  it("returns empty array when given no problems", async () => {
    expect(await enrichProblemsForFeed(db, [], null)).toEqual([]);
  });

  it("attaches author bio, attachments, recent comments, solutions count, and viewer faced state", async () => {
    const created = await createProblem(db, priya.id, {
      title: "Evening bus delays on route 42",
      description: "Buses bunch up after 6pm and leave commuters stranded for 45 minutes.",
      whoExperiences: "Daily commuters",
      workaround: "Splitting rides",
      frequency: "daily",
      impact: "high",
      tags: ["transport"],
    });
    if (!created.ok) throw new Error("expected problem creation");

    await contribute(db, arjun.id, created.problem.id, { experience: "Same issue every evening." });
    await db.insert(schema.problemAttachments).values([
      {
        problemId: created.problem.id,
        kind: "file",
        name: "bus-stop.png",
        contentType: "image/png",
        size: 1024,
        storageKey: "test-key-1",
      },
      {
        problemId: created.problem.id,
        kind: "file",
        name: "schedule.pdf",
        contentType: "application/pdf",
        size: 2048,
        storageKey: "test-key-2",
      },
      {
        problemId: created.problem.id,
        kind: "link",
        name: "Route map",
        url: "https://example.com/route-42",
      },
    ]);

    for (let i = 1; i <= 4; i++) {
      await addComment(db, arjun.id, created.problem.id, `Comment ${i}`);
    }
    await db.insert(schema.solutions).values({
      problemId: created.problem.id,
      authorId: arjun.id,
      body: "Publish live GPS tracker",
    });

    const [post] = await enrichProblemsForFeed(db, [created.problem], arjun.id);
    expect(post.authorMeta).toMatchObject({
      profession: "Product Designer",
      city: "Chennai",
      country: "IN",
      verified: false,
    });
    expect(post.images).toHaveLength(1);
    expect(post.images[0]).toMatchObject({
      name: "bus-stop.png",
      href: `/problems/${created.problem.id}/attachments/${post.images[0].id}`,
    });
    expect(post.links).toEqual([{ id: post.links[0].id, name: "Route map", url: "https://example.com/route-42" }]);
    expect(post.filesCount).toBe(1);
    expect(post.commentCount).toBe(4);
    expect(post.recentComments).toHaveLength(3);
    expect(post.recentComments.map((c) => c.body)).toEqual(["Comment 2", "Comment 3", "Comment 4"]);
    expect(post.solutionCount).toBe(1);
    expect(post.viewerFaced).toBe(true);
  });

  it("sets viewerFaced=false when signed out or viewer has not contributed", async () => {
    const created = await createProblem(db, priya.id, {
      title: "Broken streetlamp near market",
      description: "Corner light has been off for three weeks making night walks unsafe.",
      whoExperiences: "Residents",
      workaround: null,
      frequency: "daily",
      impact: "medium",
      tags: ["safety"],
    });
    if (!created.ok) throw new Error("expected problem creation");

    const [signedOut] = await enrichProblemsForFeed(db, [created.problem], null);
    const [otherViewer] = await enrichProblemsForFeed(db, [created.problem], arjun.id);
    expect(signedOut.viewerFaced).toBe(false);
    expect(otherViewer.viewerFaced).toBe(false);
  });
});
