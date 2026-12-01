import { and, asc, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { schema, type Db } from "./db";
import { isUuid } from "./ids";
import { notify } from "./notifications";
import { normaliseText } from "./text";

/**
 * Treasure Hunt: Precious Problems are paid work, run like a freelance job.
 *
 *   open ──assign(application, deadline)──▶ assigned ──submit──▶ submitted ──accept──▶ completed
 *                                              ▲                     │
 *                                              └────── send back ────┘
 *   assigned past its deadline: the poster may reassign (another application, new deadline)
 *   or reopen (back to open, nobody assigned).
 *
 * Only verified accounts post. Only the poster assigns, accepts, sends back, reassigns or reopens.
 * The assignee (or, for a Clan application, any member of that Clan) submits. Community stars on
 * submissions are shown but decide nothing. Payment happens outside the platform.
 */

const { preciousProblems: pp, huntApplications: apps, huntSubmissions: subs, huntSubmissionStars: stars, clanMembers, users } = schema;

export const HUNT_LIMITS = {
  title: { min: 5, max: 120 },
  description: { min: 20, max: 5000 },
  pitch: { min: 10, max: 2000 },
  work: { min: 10, max: 5000 },
  note: { max: 1000 },
  reward: { min: 1, max: 100_000_000 },
  links: 5,
} as const;
export const CURRENCIES = ["INR", "USD", "EUR", "GBP"] as const;
export type Currency = (typeof CURRENCIES)[number];
export type HuntStatus = "open" | "assigned" | "submitted" | "completed";

export type HuntRefusal =
  | "not_found"
  | "not_verified"
  | "suspended"
  | "not_poster"
  | "own_hunt"
  | "already_applied"
  | "not_member"
  | "wrong_state"
  | "not_assignee"
  | "deadline_not_passed"
  | "bad_deadline"
  | "same_assignee";
export type HuntResult<T = object> = ({ ok: true } & T) | { ok: false; reason: HuntRefusal } | { ok: false; errors: Record<string, string> };

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function cleanLinks(raw: unknown, errors: Record<string, string>): string[] {
  const links = [...new Set((Array.isArray(raw) ? raw : []).map((l) => (typeof l === "string" ? l.trim() : "")).filter(Boolean))];
  if (links.length > HUNT_LIMITS.links) errors.links = `Add at most ${HUNT_LIMITS.links} links.`;
  else if (links.some((l) => !isHttpsUrl(l))) errors.links = "Links must start with https://.";
  return links;
}

function lengthError(value: string, { min, max }: { min: number; max: number }, label: string) {
  return value.length < min ? `${label} needs at least ${min} characters.` : value.length > max ? `${label} can be at most ${max} characters.` : null;
}

async function person(db: Db, userId: string) {
  const [u] = await db.select({ name: users.name, verifiedAt: users.verifiedAt, suspendedAt: users.suspendedAt }).from(users).where(eq(users.id, userId));
  return u ?? null;
}

async function load(db: Db, preciousId: string) {
  if (!isUuid(preciousId)) return null;
  const [row] = await db.select().from(pp).where(and(eq(pp.id, preciousId), isNull(pp.hiddenAt)));
  return row ?? null;
}

const href = (id: string) => `/treasure-hunt/${id}`;

// ---- Posting ----------------------------------------------------------------------------------

export type PreciousInput = { title: string; description: string; rewardAmount: number; rewardCurrency: string; links?: string[] };

export async function createPrecious(db: Db, userId: string, input: PreciousInput): Promise<HuntResult<{ id: string }>> {
  const me = await person(db, userId);
  if (!me?.verifiedAt) return { ok: false, reason: "not_verified" };
  if (me.suspendedAt) return { ok: false, reason: "suspended" };

  const errors: Record<string, string> = {};
  const title = normaliseText(input.title).replace(/\s+/g, " ");
  const description = normaliseText(input.description);
  const t = lengthError(title, HUNT_LIMITS.title, "Title");
  if (t) errors.title = t;
  const d = lengthError(description, HUNT_LIMITS.description, "Description");
  if (d) errors.description = d;
  const amount = Number(input.rewardAmount);
  if (!Number.isInteger(amount) || amount < HUNT_LIMITS.reward.min || amount > HUNT_LIMITS.reward.max) errors.rewardAmount = "Enter the reward as a whole number.";
  if (!(CURRENCIES as readonly string[]).includes(input.rewardCurrency)) errors.rewardCurrency = "Choose a currency.";
  const links = cleanLinks(input.links, errors);
  if (Object.keys(errors).length) return { ok: false, errors };

  const [row] = await db
    .insert(pp)
    .values({ posterId: userId, title, description, rewardAmount: amount, rewardCurrency: input.rewardCurrency, links })
    .returning({ id: pp.id });
  return { ok: true, id: row.id };
}

// ---- Reading ----------------------------------------------------------------------------------

export type PreciousSummary = {
  id: string;
  title: string;
  description: string;
  reward: { amount: number; currency: string };
  status: HuntStatus;
  poster: { id: string; name: string; avatarUrl: string | null; verified: boolean };
  applications: number;
  deadline: Date | null;
  createdAt: Date;
};

/** The Treasure Hunt tab: open work first, then the rest, newest first. */
export async function listPrecious(db: Db, { status }: { status?: HuntStatus } = {}): Promise<PreciousSummary[]> {
  const counts = db.select({ preciousId: apps.preciousId, n: count().as("n") }).from(apps).groupBy(apps.preciousId).as("counts");
  const rows = await db
    .select({ p: pp, poster: { id: users.id, name: users.name, avatarUrl: users.avatarUrl, verifiedAt: users.verifiedAt }, n: counts.n })
    .from(pp)
    .innerJoin(users, eq(users.id, pp.posterId))
    .leftJoin(counts, eq(counts.preciousId, pp.id))
    .where(and(isNull(pp.hiddenAt), status ? eq(pp.status, status) : undefined))
    .orderBy(desc(pp.createdAt));
  const order: Record<HuntStatus, number> = { open: 0, assigned: 1, submitted: 1, completed: 2 };
  return rows
    .map(({ p, poster, n }) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      reward: { amount: p.rewardAmount, currency: p.rewardCurrency },
      status: p.status,
      poster: { id: poster.id, name: poster.name, avatarUrl: poster.avatarUrl, verified: Boolean(poster.verifiedAt) },
      applications: Number(n ?? 0),
      deadline: p.deadline,
      createdAt: p.createdAt,
    }))
    .sort((a, b) => order[a.status] - order[b.status]);
}

export type ApplicationView = {
  id: string;
  applicant: { id: string; name: string; avatarUrl: string | null };
  clan: { id: string; slug: string; name: string } | null;
  pitch: string;
  createdAt: Date;
};
export type SubmissionView = { id: string; body: string; links: string[]; decision: "pending" | "accepted" | "sent_back"; note: string | null; stars: number; myStar: boolean; createdAt: Date };

export type PreciousView = PreciousSummary & {
  links: string[];
  completedAt: Date | null;
  /** Everyone sees who the work is assigned to. */
  assignee: ApplicationView | null;
  /** The poster sees all applications; an applicant sees only their own. */
  applicationsVisible: ApplicationView[];
  submissions: SubmissionView[];
  viewer: { isPoster: boolean; isAssignee: boolean; myApplication: ApplicationView | null; deadlinePassed: boolean };
};

export async function getPrecious(db: Db, preciousId: string, viewerId: string | null, now = new Date()): Promise<PreciousView | null> {
  const p = await load(db, preciousId);
  if (!p) return null;
  const c = schema.clans;
  const [posterRow] = await db.select({ id: users.id, name: users.name, avatarUrl: users.avatarUrl, verifiedAt: users.verifiedAt }).from(users).where(eq(users.id, p.posterId));
  const poster = { id: posterRow.id, name: posterRow.name, avatarUrl: posterRow.avatarUrl, verified: Boolean(posterRow.verifiedAt) };
  const appRows = await db
    .select({ a: apps, applicant: { id: users.id, name: users.name, avatarUrl: users.avatarUrl }, clan: { id: c.id, slug: c.slug, name: c.name } })
    .from(apps)
    .innerJoin(users, eq(users.id, apps.applicantId))
    .leftJoin(c, eq(c.id, apps.clanId))
    .where(eq(apps.preciousId, p.id))
    .orderBy(asc(apps.createdAt));
  const applications: ApplicationView[] = appRows.map(({ a, applicant, clan }) => ({ id: a.id, applicant, clan: clan?.id ? clan : null, pitch: a.pitch, createdAt: a.createdAt }));
  const assignee = applications.find((a) => a.id === p.assignedApplicationId) ?? null;
  const isPoster = viewerId === p.posterId;
  const isAssignee = Boolean(viewerId && assignee && (await canActFor(db, viewerId, assignee)));
  const myApplication = applications.find((a) => a.applicant.id === viewerId) ?? null;

  const subRows = await db.select().from(subs).where(eq(subs.preciousId, p.id)).orderBy(asc(subs.createdAt));
  const subIds = subRows.map((s) => s.id);
  const starRows = subIds.length ? await db.select().from(stars).where(inArray(stars.submissionId, subIds)) : [];
  const submissions: SubmissionView[] = subRows.map((s) => ({
    id: s.id,
    body: s.body,
    links: s.links,
    decision: s.decision,
    note: s.note,
    stars: starRows.filter((r) => r.submissionId === s.id).length,
    myStar: starRows.some((r) => r.submissionId === s.id && r.userId === viewerId),
    createdAt: s.createdAt,
  }));

  return {
    id: p.id,
    title: p.title,
    description: p.description,
    reward: { amount: p.rewardAmount, currency: p.rewardCurrency },
    status: p.status,
    poster,
    applications: applications.length,
    deadline: p.deadline,
    createdAt: p.createdAt,
    links: p.links,
    completedAt: p.completedAt,
    assignee,
    applicationsVisible: isPoster ? applications : myApplication ? [myApplication] : [],
    submissions,
    viewer: { isPoster, isAssignee, myApplication, deadlinePassed: Boolean(p.deadline && p.deadline < now) },
  };
}

/** The applicant themselves, or any active member of the Clan they applied for. */
async function canActFor(db: Db, userId: string, application: { applicant: { id: string }; clan: { id: string } | null }) {
  if (application.applicant.id === userId) return true;
  if (!application.clan) return false;
  const [m] = await db
    .select({ id: clanMembers.userId })
    .from(clanMembers)
    .where(and(eq(clanMembers.clanId, application.clan.id), eq(clanMembers.userId, userId), eq(clanMembers.status, "active")));
  return Boolean(m);
}

// ---- Applying ---------------------------------------------------------------------------------

export async function applyForPrecious(db: Db, userId: string, preciousId: string, input: { pitch: string; clanId?: string | null }): Promise<HuntResult<{ id: string }>> {
  const p = await load(db, preciousId);
  if (!p) return { ok: false, reason: "not_found" };
  if (p.posterId === userId) return { ok: false, reason: "own_hunt" };
  if (p.status === "completed") return { ok: false, reason: "wrong_state" };
  const me = await person(db, userId);
  if (me?.suspendedAt) return { ok: false, reason: "suspended" };
  const pitch = normaliseText(input.pitch);
  const e = lengthError(pitch, HUNT_LIMITS.pitch, "Your pitch");
  if (e) return { ok: false, errors: { pitch: e } };
  const clanId = input.clanId || null;
  if (clanId) {
    const [m] = isUuid(clanId)
      ? await db.select({ id: clanMembers.userId }).from(clanMembers).where(and(eq(clanMembers.clanId, clanId), eq(clanMembers.userId, userId), eq(clanMembers.status, "active")))
      : [];
    if (!m) return { ok: false, reason: "not_member" };
  }
  const [row] = await db.insert(apps).values({ preciousId, applicantId: userId, clanId, pitch }).onConflictDoNothing().returning({ id: apps.id });
  if (!row) return { ok: false, reason: "already_applied" };
  await notify(db, p.posterId, { type: "hunt_application", actorId: userId, text: `${me?.name ?? "Someone"} applied to “${p.title}”`, href: href(p.id) });
  return { ok: true, id: row.id };
}

// ---- Poster decisions -------------------------------------------------------------------------

async function applicationOf(db: Db, preciousId: string, applicationId: string) {
  if (!isUuid(applicationId)) return null;
  const [a] = await db.select().from(apps).where(and(eq(apps.id, applicationId), eq(apps.preciousId, preciousId)));
  return a ?? null;
}

/** Assigns the work to one application with a deadline. open → assigned. */
export async function assignPrecious(db: Db, posterId: string, preciousId: string, applicationId: string, deadline: Date, now = new Date()): Promise<HuntResult> {
  const p = await load(db, preciousId);
  if (!p) return { ok: false, reason: "not_found" };
  if (p.posterId !== posterId) return { ok: false, reason: "not_poster" };
  if (p.status !== "open") return { ok: false, reason: "wrong_state" };
  if (!(deadline instanceof Date) || Number.isNaN(deadline.getTime()) || deadline <= now) return { ok: false, reason: "bad_deadline" };
  const a = await applicationOf(db, preciousId, applicationId);
  if (!a) return { ok: false, reason: "not_found" };
  await db.update(pp).set({ status: "assigned", assignedApplicationId: a.id, deadline, updatedAt: now }).where(and(eq(pp.id, p.id), eq(pp.status, "open")));
  await notify(db, a.applicantId, { type: "hunt_assigned", actorId: posterId, text: `“${p.title}” is assigned to you`, href: href(p.id) });
  return { ok: true };
}

/** After a missed deadline: hand the work to another application with a new deadline. */
export async function reassignPrecious(db: Db, posterId: string, preciousId: string, applicationId: string, deadline: Date, now = new Date()): Promise<HuntResult> {
  const p = await load(db, preciousId);
  if (!p) return { ok: false, reason: "not_found" };
  if (p.posterId !== posterId) return { ok: false, reason: "not_poster" };
  if (p.status !== "assigned") return { ok: false, reason: "wrong_state" };
  if (!p.deadline || p.deadline >= now) return { ok: false, reason: "deadline_not_passed" };
  if (!(deadline instanceof Date) || Number.isNaN(deadline.getTime()) || deadline <= now) return { ok: false, reason: "bad_deadline" };
  if (applicationId === p.assignedApplicationId) return { ok: false, reason: "same_assignee" };
  const a = await applicationOf(db, preciousId, applicationId);
  if (!a) return { ok: false, reason: "not_found" };
  await db.update(pp).set({ assignedApplicationId: a.id, deadline, updatedAt: now }).where(eq(pp.id, p.id));
  await notify(db, a.applicantId, { type: "hunt_assigned", actorId: posterId, text: `“${p.title}” is assigned to you`, href: href(p.id) });
  return { ok: true };
}

/** After a missed deadline: back to open, nobody assigned. */
export async function reopenPrecious(db: Db, posterId: string, preciousId: string, now = new Date()): Promise<HuntResult> {
  const p = await load(db, preciousId);
  if (!p) return { ok: false, reason: "not_found" };
  if (p.posterId !== posterId) return { ok: false, reason: "not_poster" };
  if (p.status !== "assigned") return { ok: false, reason: "wrong_state" };
  if (!p.deadline || p.deadline >= now) return { ok: false, reason: "deadline_not_passed" };
  await db.update(pp).set({ status: "open", assignedApplicationId: null, deadline: null, updatedAt: now }).where(eq(pp.id, p.id));
  return { ok: true };
}

/** The assignee hands in the work. assigned → submitted. */
export async function submitWork(db: Db, userId: string, preciousId: string, input: { body: string; links?: string[] }): Promise<HuntResult<{ id: string }>> {
  const p = await load(db, preciousId);
  if (!p) return { ok: false, reason: "not_found" };
  if (p.status !== "assigned" || !p.assignedApplicationId) return { ok: false, reason: "wrong_state" };
  const [a] = await db.select().from(apps).where(eq(apps.id, p.assignedApplicationId));
  if (!a || !(await canActFor(db, userId, { applicant: { id: a.applicantId }, clan: a.clanId ? { id: a.clanId } : null }))) return { ok: false, reason: "not_assignee" };
  const errors: Record<string, string> = {};
  const body = normaliseText(input.body);
  const e = lengthError(body, HUNT_LIMITS.work, "Your description of the work");
  if (e) errors.body = e;
  const links = cleanLinks(input.links, errors);
  if (Object.keys(errors).length) return { ok: false, errors };

  const [row] = await db.insert(subs).values({ preciousId, applicationId: a.id, body, links }).returning({ id: subs.id });
  await db.update(pp).set({ status: "submitted", updatedAt: new Date() }).where(eq(pp.id, p.id));
  await notify(db, p.posterId, { type: "hunt_submitted", actorId: userId, text: `Work was submitted on “${p.title}”`, href: href(p.id) });
  return { ok: true, id: row.id };
}

async function latestSubmission(db: Db, preciousId: string) {
  const [s] = await db.select().from(subs).where(and(eq(subs.preciousId, preciousId), eq(subs.decision, "pending"))).orderBy(desc(subs.createdAt)).limit(1);
  return s ?? null;
}

/** The poster accepts the work: the job is completed. submitted → completed. */
export async function acceptWork(db: Db, posterId: string, preciousId: string): Promise<HuntResult> {
  const p = await load(db, preciousId);
  if (!p) return { ok: false, reason: "not_found" };
  if (p.posterId !== posterId) return { ok: false, reason: "not_poster" };
  if (p.status !== "submitted") return { ok: false, reason: "wrong_state" };
  const s = await latestSubmission(db, p.id);
  if (s) await db.update(subs).set({ decision: "accepted" }).where(eq(subs.id, s.id));
  await db.update(pp).set({ status: "completed", completedAt: new Date(), updatedAt: new Date() }).where(eq(pp.id, p.id));
  const [a] = p.assignedApplicationId ? await db.select().from(apps).where(eq(apps.id, p.assignedApplicationId)) : [];
  if (a) await notify(db, a.applicantId, { type: "hunt_accepted", actorId: posterId, text: `Your work on “${p.title}” was accepted`, href: href(p.id) });
  return { ok: true };
}

/** The poster sends the work back with a note. submitted → assigned. */
export async function sendBackWork(db: Db, posterId: string, preciousId: string, rawNote: string): Promise<HuntResult> {
  const p = await load(db, preciousId);
  if (!p) return { ok: false, reason: "not_found" };
  if (p.posterId !== posterId) return { ok: false, reason: "not_poster" };
  if (p.status !== "submitted") return { ok: false, reason: "wrong_state" };
  const note = normaliseText(rawNote);
  if (!note) return { ok: false, errors: { note: "Say what needs to change." } };
  if (note.length > HUNT_LIMITS.note.max) return { ok: false, errors: { note: `A note can be at most ${HUNT_LIMITS.note.max} characters.` } };
  const s = await latestSubmission(db, p.id);
  if (s) await db.update(subs).set({ decision: "sent_back", note }).where(eq(subs.id, s.id));
  await db.update(pp).set({ status: "assigned", updatedAt: new Date() }).where(eq(pp.id, p.id));
  const [a] = p.assignedApplicationId ? await db.select().from(apps).where(eq(apps.id, p.assignedApplicationId)) : [];
  if (a) await notify(db, a.applicantId, { type: "hunt_sent_back", actorId: posterId, text: `Your work on “${p.title}” was sent back`, href: href(p.id) });
  return { ok: true };
}

/** A community star on submitted work: a quality signal only. Not from the poster or the worker. */
export async function starSubmission(db: Db, userId: string, submissionId: string, star: boolean): Promise<HuntResult> {
  if (!isUuid(submissionId)) return { ok: false, reason: "not_found" };
  const [s] = await db.select({ preciousId: subs.preciousId, applicationId: subs.applicationId }).from(subs).where(eq(subs.id, submissionId));
  if (!s) return { ok: false, reason: "not_found" };
  const p = await load(db, s.preciousId);
  const [a] = await db.select().from(apps).where(eq(apps.id, s.applicationId));
  if (!p || p.posterId === userId || a?.applicantId === userId) return { ok: false, reason: "own_hunt" };
  if (star) await db.insert(stars).values({ submissionId, userId }).onConflictDoNothing();
  else await db.delete(stars).where(and(eq(stars.submissionId, submissionId), eq(stars.userId, userId)));
  return { ok: true };
}

/** Completed jobs for the Treasury: by person (as applicant) or by Clan. */
export async function completedHunts(db: Db, by: { userId?: string; clanId?: string }) {
  const rows = await db
    .select({ id: pp.id, title: pp.title, rewardAmount: pp.rewardAmount, rewardCurrency: pp.rewardCurrency, completedAt: pp.completedAt })
    .from(pp)
    .innerJoin(apps, eq(apps.id, pp.assignedApplicationId))
    .where(and(eq(pp.status, "completed"), isNull(pp.hiddenAt), by.userId ? eq(apps.applicantId, by.userId) : undefined, by.clanId ? eq(apps.clanId, by.clanId) : undefined))
    .orderBy(desc(pp.completedAt));
  return rows;
}

// ---- Files on a Precious Problem (poster only) ---------------------------------------------------

export const HUNT_FILE_LIMIT = 5;

/** Records a file whose bytes are already stored under `storageKey`. Only the poster; at most five. */
export async function addHuntFile(db: Db, userId: string, preciousId: string, input: { name: string; contentType: string; size: number; storageKey: string }): Promise<{ ok: true } | { ok: false; reason: "not_found" | "not_poster" | "limit" }> {
  const p = await load(db, preciousId);
  if (!p) return { ok: false, reason: "not_found" };
  if (p.posterId !== userId) return { ok: false, reason: "not_poster" };
  const [{ n }] = await db.select({ n: count() }).from(schema.huntFiles).where(eq(schema.huntFiles.preciousId, p.id));
  if (Number(n) >= HUNT_FILE_LIMIT) return { ok: false, reason: "limit" };
  await db.insert(schema.huntFiles).values({ preciousId: p.id, ...input });
  return { ok: true };
}

export async function listHuntFiles(db: Db, preciousId: string) {
  if (!isUuid(preciousId)) return [];
  return db
    .select({ id: schema.huntFiles.id, name: schema.huntFiles.name, contentType: schema.huntFiles.contentType, size: schema.huntFiles.size })
    .from(schema.huntFiles)
    .where(eq(schema.huntFiles.preciousId, preciousId))
    .orderBy(asc(schema.huntFiles.createdAt));
}

/** A Precious Problem's file for download (public like the job itself, unless the job is hidden). */
export async function getHuntFile(db: Db, preciousId: string, fileId: string) {
  if (!(await load(db, preciousId)) || !isUuid(fileId)) return null;
  const [f] = await db.select().from(schema.huntFiles).where(and(eq(schema.huntFiles.id, fileId), eq(schema.huntFiles.preciousId, preciousId)));
  return f ?? null;
}
