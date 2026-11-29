import { and, desc, eq } from "drizzle-orm";
import { schema, type Db } from "./db";
import { isUuid } from "./ids";
import { isAdmin } from "./admin";
import { notify } from "./notifications";
import { normaliseText } from "./text";

/**
 * Moderation. People report content (or a person) with a reason; the AI check adds flags of its
 * own. Both land in one admin queue. Nothing is removed automatically: an admin resolves each
 * report by hiding the content, warning or suspending its author, removing their verification,
 * or dismissing it. Hidden content disappears from every list and page (see the hiddenAt filters).
 */

export const REPORT_TARGETS = ["problem", "solution", "comment", "message", "precious", "user"] as const;
export type ReportTarget = (typeof REPORT_TARGETS)[number];
export const REPORT_LIMITS = { reason: { min: 5, max: 500 }, warning: { min: 5, max: 500 } } as const;
export type ResolveAction = "hide" | "warn" | "suspend" | "unverify" | "dismiss";

const { reports, users } = schema;

export type TargetInfo = { authorId: string; preview: string; href: string; hidden: boolean };

/** Who made the target, a short preview, and where it lives. Null if it doesn't exist. */
export async function targetInfo(db: Db, type: ReportTarget, id: string): Promise<TargetInfo | null> {
  if (!isUuid(id)) return null;
  const s = schema;
  switch (type) {
    case "problem": {
      const [r] = await db.select().from(s.problems).where(eq(s.problems.id, id));
      return r && { authorId: r.authorId, preview: r.title, href: `/problems/${r.id}`, hidden: r.hiddenAt !== null };
    }
    case "solution": {
      const [r] = await db.select().from(s.solutions).where(eq(s.solutions.id, id));
      return r && { authorId: r.authorId, preview: r.body, href: `/problems/${r.problemId}#solution-${r.id}`, hidden: r.hiddenAt !== null };
    }
    case "comment": {
      const [r] = await db.select().from(s.comments).where(eq(s.comments.id, id));
      return r && { authorId: r.authorId, preview: r.body, href: `/problems/${r.problemId}#comments-heading`, hidden: r.hiddenAt !== null };
    }
    case "message": {
      const [r] = await db.select().from(s.messages).where(eq(s.messages.id, id));
      return r && { authorId: r.authorId, preview: r.body, href: `/admin/reports`, hidden: r.hiddenAt !== null };
    }
    case "precious": {
      const [r] = await db.select().from(s.preciousProblems).where(eq(s.preciousProblems.id, id));
      return r && { authorId: r.posterId, preview: r.title, href: `/treasure-hunt/${r.id}`, hidden: r.hiddenAt !== null };
    }
    case "user": {
      const [r] = await db.select().from(users).where(eq(users.id, id));
      return r && { authorId: r.id, preview: r.name, href: `/people/${r.id}`, hidden: false };
    }
  }
}

export type ReportResult = { ok: true } | { ok: false; error: string };

/** A person reports something. Reporting the same thing twice while it's open keeps one report. */
export async function report(db: Db, reporterId: string, input: { targetType: string; targetId: string; reason: string }): Promise<ReportResult> {
  if (!(REPORT_TARGETS as readonly string[]).includes(input.targetType)) return { ok: false, error: "That can't be reported." };
  const targetType = input.targetType as ReportTarget;
  const reason = normaliseText(input.reason).replace(/\s+/g, " ");
  if (reason.length < REPORT_LIMITS.reason.min) return { ok: false, error: "Say briefly what is wrong." };
  if (reason.length > REPORT_LIMITS.reason.max) return { ok: false, error: `Keep it under ${REPORT_LIMITS.reason.max} characters.` };
  if (!(await targetInfo(db, targetType, input.targetId))) return { ok: false, error: "That no longer exists." };

  const [existing] = await db
    .select({ id: reports.id })
    .from(reports)
    .where(and(eq(reports.targetType, targetType), eq(reports.targetId, input.targetId), eq(reports.reporterId, reporterId), eq(reports.status, "open")));
  if (!existing) await db.insert(reports).values({ targetType, targetId: input.targetId, reporterId, reason, source: "user" });
  return { ok: true };
}

/** The AI check flags something for review (see core/flagging.ts). */
export async function flagForReview(db: Db, targetType: ReportTarget, targetId: string, reason: string): Promise<void> {
  await db.insert(reports).values({ targetType, targetId, reason: reason.slice(0, REPORT_LIMITS.reason.max), source: "ai" });
}

export type QueueItem = {
  id: string;
  targetType: ReportTarget;
  targetId: string;
  source: "user" | "ai";
  reason: string;
  reporter: string | null;
  createdAt: Date;
  target: (TargetInfo & { authorName: string; authorVerified: boolean; authorSuspended: boolean }) | null;
};

/** Open reports and AI flags, newest first. Admins only (null for anyone else). */
export async function listQueue(db: Db, adminId: string): Promise<QueueItem[] | null> {
  if (!(await isAdmin(db, adminId))) return null;
  const rows = await db
    .select({ r: reports, reporter: users.name })
    .from(reports)
    .leftJoin(users, eq(users.id, reports.reporterId))
    .where(eq(reports.status, "open"))
    .orderBy(desc(reports.createdAt))
    .limit(100);
  return Promise.all(
    rows.map(async ({ r, reporter }) => {
      const info = await targetInfo(db, r.targetType, r.targetId);
      const [author] = info ? await db.select().from(users).where(eq(users.id, info.authorId)) : [];
      return {
        id: r.id,
        targetType: r.targetType,
        targetId: r.targetId,
        source: r.source,
        reason: r.reason,
        reporter,
        createdAt: r.createdAt,
        target: info && author ? { ...info, authorName: author.name, authorVerified: author.verifiedAt !== null, authorSuspended: author.suspendedAt !== null } : null,
      };
    }),
  );
}

const HIDEABLE: Partial<Record<ReportTarget, typeof schema.problems | typeof schema.solutions | typeof schema.comments | typeof schema.messages | typeof schema.preciousProblems>> = {
  problem: schema.problems,
  solution: schema.solutions,
  comment: schema.comments,
  message: schema.messages,
  precious: schema.preciousProblems,
};

const RESOLUTION: Record<ResolveAction, string> = {
  hide: "Hidden",
  warn: "Warned the author",
  suspend: "Suspended the author",
  unverify: "Removed the author's verification",
  dismiss: "Dismissed",
};

export type ResolveResult = { ok: true } | { ok: false; reason: "not_admin" | "not_found" | "not_hideable" | "bad_message" };

/** An admin acts on a report. Hiding also closes every other open report on the same target. */
export async function resolveReport(db: Db, adminId: string, reportId: string, action: ResolveAction, message = ""): Promise<ResolveResult> {
  if (!(await isAdmin(db, adminId))) return { ok: false, reason: "not_admin" };
  if (!isUuid(reportId)) return { ok: false, reason: "not_found" };
  const [r] = await db.select().from(reports).where(and(eq(reports.id, reportId), eq(reports.status, "open")));
  if (!r) return { ok: false, reason: "not_found" };
  const info = await targetInfo(db, r.targetType, r.targetId);
  if (!info && action !== "dismiss") return { ok: false, reason: "not_found" };
  const now = new Date();

  if (action === "hide") {
    const table = HIDEABLE[r.targetType];
    if (!table) return { ok: false, reason: "not_hideable" };
    await db.update(table).set({ hiddenAt: now }).where(eq(table.id, r.targetId));
  } else if (action === "warn") {
    const text = normaliseText(message);
    if (text.length < REPORT_LIMITS.warning.min || text.length > REPORT_LIMITS.warning.max) return { ok: false, reason: "bad_message" };
    await db.insert(schema.userWarnings).values({ userId: info!.authorId, adminId, message: text });
    await notify(db, info!.authorId, { type: "account_warning", actorId: adminId, text: `A warning from the Connectify team: ${text}`, href: "/notifications" });
  } else if (action === "suspend") {
    await db.update(users).set({ suspendedAt: now }).where(eq(users.id, info!.authorId));
  } else if (action === "unverify") {
    await db.update(users).set({ verifiedAt: null }).where(eq(users.id, info!.authorId));
  }

  const resolved = { status: "resolved" as const, resolution: RESOLUTION[action], resolvedBy: adminId, resolvedAt: now };
  if (action === "hide") {
    await db.update(reports).set(resolved).where(and(eq(reports.targetType, r.targetType), eq(reports.targetId, r.targetId), eq(reports.status, "open")));
  } else {
    await db.update(reports).set(resolved).where(eq(reports.id, r.id));
  }
  return { ok: true };
}

/** Lifts a suspension. Admins only. */
export async function unsuspend(db: Db, adminId: string, userId: string): Promise<ResolveResult> {
  if (!(await isAdmin(db, adminId))) return { ok: false, reason: "not_admin" };
  if (!isUuid(userId)) return { ok: false, reason: "not_found" };
  await db.update(users).set({ suspendedAt: null }).where(eq(users.id, userId));
  return { ok: true };
}
