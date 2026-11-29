import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { isVerified, setRoleByEmailOrId, setVerified } from "./admin";
import { createClan } from "./clans";
import { addComment, listComments } from "./comments";
import { contribute } from "./contributions";
import { wordEmbeddings } from "./embeddings";
import { listForYou } from "./follows";
import { listNotifications } from "./notifications";
import { createProblem, getProblem, listLatestProblems } from "./problems";
import { listQueue, report, resolveReport, unsuspend } from "./moderation";
import { search } from "./search";
import { updateSetting } from "./settings";
import { embedProblem, relatedProblems } from "./similarity";
import { listSolutions, proposeSolution, starSolution } from "./solutions";
import { getTreasury } from "./treasury";
import { ensureUser, isSuspended, type User } from "./users";

let db: Db;
let close: () => Promise<void>;
let admin: User;
let author: User;
let reporter: User;
let problemId: string;

const input = (title: string) => ({ title, description: "The water tanker skips our street every single week.", whoExperiences: "Families", frequency: "weekly" as const, impact: "high" as const, tags: ["water"] });

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  admin = await ensureUser(db, { authId: "test|admin", name: "Team" });
  await setRoleByEmailOrId(db, admin.id, "admin");
  author = await ensureUser(db, { authId: "test|author", name: "Spammy" });
  reporter = await ensureUser(db, { authId: "test|reporter", name: "Careful" });
  const r = await createProblem(db, author.id, input("Water tanker never comes"));
  if (!r.ok) throw new Error("setup");
  problemId = r.problem.id;
});
afterEach(async () => {
  await close();
});

async function openReportId() {
  const queue = await listQueue(db, admin.id);
  if (!queue?.length) throw new Error("empty queue");
  return queue[0].id;
}

describe("reports", () => {
  it("land in the admin queue with what was reported; only admins see the queue", async () => {
    expect(await report(db, reporter.id, { targetType: "problem", targetId: problemId, reason: "x" })).toMatchObject({ ok: false });
    expect(await report(db, reporter.id, { targetType: "nonsense", targetId: problemId, reason: "Spam link" })).toMatchObject({ ok: false });
    expect(await report(db, reporter.id, { targetType: "problem", targetId: problemId, reason: "Spam link in the text" })).toEqual({ ok: true });
    expect(await report(db, reporter.id, { targetType: "problem", targetId: problemId, reason: "Spam again" })).toEqual({ ok: true }); // kept as one

    expect(await listQueue(db, reporter.id)).toBeNull();
    const queue = await listQueue(db, admin.id);
    expect(queue).toHaveLength(1);
    expect(queue![0]).toMatchObject({ source: "user", reporter: "Careful", target: { preview: "Water tanker never comes", authorName: "Spammy" } });
  });

  it("can target solutions, comments, people and more", async () => {
    const s = await proposeSolution(db, reporter.id, problemId, { body: "Buy my product at a discount, link in bio, best fix ever." });
    const c = await addComment(db, reporter.id, problemId, "Rude comment here");
    if (!s.ok || !c.ok) throw new Error("setup");
    for (const [targetType, targetId] of [["solution", s.solutionId], ["comment", c.comment.id], ["user", author.id]] as const) {
      expect(await report(db, author.id, { targetType, targetId, reason: "Not appropriate here" })).toEqual({ ok: true });
    }
    expect(await listQueue(db, admin.id)).toHaveLength(3);
  });
});

describe("admin actions", () => {
  it("hide: the Problem disappears from feeds, search, related Problems, For-you and its page", async () => {
    const other = await createProblem(db, reporter.id, input("Water tanker comes late"));
    if (!other.ok) throw new Error("setup");
    await embedProblem(db, wordEmbeddings, problemId);
    await embedProblem(db, wordEmbeddings, other.problem.id);
    await updateSetting(db, "related_min_score", 1);
    expect((await relatedProblems(db, other.problem.id)).map((r) => r.problem.id)).toEqual([problemId]);

    await report(db, reporter.id, { targetType: "problem", targetId: problemId, reason: "Spam link in the text" });
    expect(await resolveReport(db, reporter.id, await openReportId(), "hide")).toEqual({ ok: false, reason: "not_admin" });
    expect(await resolveReport(db, admin.id, await openReportId(), "hide")).toEqual({ ok: true });

    expect(await getProblem(db, problemId)).toBeNull();
    expect((await listLatestProblems(db)).problems.map((p) => p.id)).toEqual([other.problem.id]);
    expect((await search(db, wordEmbeddings, "tanker never")).problems.map((h) => h.problem.id)).not.toContain(problemId);
    expect(await relatedProblems(db, other.problem.id)).toEqual([]);
    expect((await listForYou(db, reporter.id)).map((i) => i.problem.id)).not.toContain(problemId);
    expect(await listQueue(db, admin.id)).toEqual([]); // resolved
  });

  it("hide: comments and Solutions disappear, and hidden Solutions leave the Treasury", async () => {
    await updateSetting(db, "starred_min_faced", 1);
    await updateSetting(db, "starred_min_normal", 1);
    const s = await proposeSolution(db, reporter.id, problemId, { body: "We fixed it by calling the tanker office every Monday morning." });
    const c = await addComment(db, reporter.id, problemId, "Rude comment here");
    if (!s.ok || !c.ok) throw new Error("setup");
    const facer = await ensureUser(db, { authId: "test|facer", name: "Facer" });
    await contribute(db, facer.id, problemId, {});
    await starSolution(db, facer.id, s.solutionId);
    await starSolution(db, admin.id, s.solutionId);
    expect((await getTreasury(db, { userId: reporter.id })).starredWins).toHaveLength(1);
    expect((await getProblem(db, problemId))?.status).toBe("solved");

    await report(db, author.id, { targetType: "solution", targetId: s.solutionId, reason: "Advertising" });
    await resolveReport(db, admin.id, await openReportId(), "hide");
    await report(db, author.id, { targetType: "comment", targetId: c.comment.id, reason: "Rude words" });
    await resolveReport(db, admin.id, await openReportId(), "hide");

    expect(await listSolutions(db, problemId, null)).toEqual([]);
    expect(await listComments(db, problemId)).toEqual([]);
    expect((await getTreasury(db, { userId: reporter.id })).starredWins).toEqual([]);
    expect((await getProblem(db, problemId))?.status).toBe("open");
  });

  it("warn notifies the author; suspend stops them posting until lifted; unverify removes verification", async () => {
    await report(db, reporter.id, { targetType: "problem", targetId: problemId, reason: "Spam link in the text" });
    expect(await resolveReport(db, admin.id, await openReportId(), "warn", "")).toEqual({ ok: false, reason: "bad_message" });
    expect(await resolveReport(db, admin.id, await openReportId(), "warn", "Please don't post links to shops.")).toEqual({ ok: true });
    expect((await listNotifications(db, author.id)).map((n) => n.type)).toEqual(["account_warning"]);

    await report(db, reporter.id, { targetType: "user", targetId: author.id, reason: "Keeps spamming" });
    await resolveReport(db, admin.id, await openReportId(), "suspend");
    expect(await isSuspended(db, author.id)).toBe(true);
    expect(await createProblem(db, author.id, input("Another post"))).toMatchObject({ ok: false, errors: { form: expect.stringContaining("suspended") } });
    expect(await addComment(db, author.id, problemId, "Can I still comment?")).toMatchObject({ ok: false, error: expect.stringContaining("suspended") });
    expect(await proposeSolution(db, author.id, problemId, { body: "A long enough solution text to pass the length rule." })).toMatchObject({ ok: false });
    expect(await createClan(db, author.id, { name: "Spam Clan" })).toMatchObject({ ok: false });
    expect(await contribute(db, author.id, problemId, {})).toMatchObject({ ok: false });

    await unsuspend(db, admin.id, author.id);
    expect((await createProblem(db, author.id, input("Back again"))).ok).toBe(true);

    await setVerified(db, admin.id, author.id, true);
    await report(db, reporter.id, { targetType: "user", targetId: author.id, reason: "Fake organisation" });
    await resolveReport(db, admin.id, await openReportId(), "unverify");
    expect(await isVerified(db, author.id)).toBe(false);
  });

  it("dismiss closes the report and changes nothing", async () => {
    await report(db, reporter.id, { targetType: "problem", targetId: problemId, reason: "I just don't like it" });
    await resolveReport(db, admin.id, await openReportId(), "dismiss");
    expect(await getProblem(db, problemId)).not.toBeNull();
    expect(await listQueue(db, admin.id)).toEqual([]);
  });
});
