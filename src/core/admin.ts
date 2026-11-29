import { asc, eq, ilike, or, sql } from "drizzle-orm";
import { schema, type Db } from "./db";
import { isUuid } from "./ids";
import { getSettings, SETTING_DEFAULTS, updateSetting, type Settings, type UpdateSettingResult } from "./settings";

/**
 * Admins are the startup team. Every admin action takes the acting person's id and checks their
 * role in the database itself, so no screen or action can skip the check.
 *
 * The first admin is made from the command line (`npm run admin -- grant <email>`); there is no
 * way to become admin from inside the app.
 */

const { users } = schema;

export type AdminRefusal = { ok: false; reason: "not_admin" | "not_found" };

export async function isAdmin(db: Db, userId: string): Promise<boolean> {
  if (!isUuid(userId)) return false;
  const [row] = await db.select({ role: users.role }).from(users).where(eq(users.id, userId));
  return row?.role === "admin";
}

/** Grants or removes admin by email or id. For the command line only (it trusts its caller). */
export async function setRoleByEmailOrId(db: Db, emailOrId: string, role: "user" | "admin"): Promise<{ name: string } | null> {
  const where = isUuid(emailOrId) ? eq(users.id, emailOrId) : sql`lower(${users.email}) = ${emailOrId.trim().toLowerCase()}`;
  const [row] = await db.update(users).set({ role, updatedAt: new Date() }).where(where).returning({ name: users.name });
  return row ?? null;
}

export type AdminPerson = { id: string; name: string; email: string | null; role: "user" | "admin"; verified: boolean; suspended: boolean };

const personView = (u: typeof users.$inferSelect): AdminPerson => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  verified: u.verifiedAt !== null,
  suspended: u.suspendedAt !== null,
});

/** People an admin is looking for, by name or email (or everyone verified when the query is empty). */
export async function findPeople(db: Db, adminId: string, query: string): Promise<AdminPerson[] | AdminRefusal> {
  if (!(await isAdmin(db, adminId))) return { ok: false, reason: "not_admin" };
  const q = query.trim();
  const pattern = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const rows = await db
    .select()
    .from(users)
    .where(q ? or(ilike(users.name, pattern), ilike(users.email, pattern)) : undefined)
    .orderBy(asc(users.name))
    .limit(30);
  return rows.map(personView);
}

/** Marks an account verified (companies, NGOs, known people) or removes it. Admins only. */
export async function setVerified(db: Db, adminId: string, userId: string, verified: boolean): Promise<{ ok: true } | AdminRefusal> {
  if (!(await isAdmin(db, adminId))) return { ok: false, reason: "not_admin" };
  if (!isUuid(userId)) return { ok: false, reason: "not_found" };
  const rows = await db
    .update(users)
    .set({ verifiedAt: verified ? new Date() : null, updatedAt: new Date() })
    .where(eq(users.id, userId))
    .returning({ id: users.id });
  return rows.length ? { ok: true } : { ok: false, reason: "not_found" };
}

export async function isVerified(db: Db, userId: string): Promise<boolean> {
  if (!isUuid(userId)) return false;
  const [row] = await db.select({ at: users.verifiedAt }).from(users).where(eq(users.id, userId));
  return Boolean(row?.at);
}

/** Every setting with its current value, for the admin settings page. Admins only. */
export async function adminSettings(db: Db, adminId: string): Promise<Settings | AdminRefusal> {
  if (!(await isAdmin(db, adminId))) return { ok: false, reason: "not_admin" };
  return getSettings(db);
}

/** Changes a setting; takes effect on the next request, no redeploy. Admins only. */
export async function changeSetting(db: Db, adminId: string, key: string, value: unknown): Promise<UpdateSettingResult | AdminRefusal> {
  if (!(await isAdmin(db, adminId))) return { ok: false, reason: "not_admin" };
  return updateSetting(db, key, value);
}

/** The settings the page lists, in order, with plain-language labels. Weights for new kinds appear automatically. */
export const SETTING_LABELS: Record<string, { label: string; help: string }> = {
  validated_min_people: { label: "Validated: people who face it", help: "Distinct people (not the author) who clicked “I face this too”." },
  validated_min_written: { label: "Validated: written experiences", help: "How many of them must also write their experience." },
  starred_min_faced: { label: "Starred Survivor: faced stars", help: "Stars from people who face the Problem." },
  starred_min_normal: { label: "Starred Survivor: other stars", help: "Stars from everyone else." },
  related_min_score: { label: "Related problems: minimum match (%)", help: "About 18 for the built-in matcher, 50 or more with a real AI model." },
  trending_weight_contribution: { label: "Trending weight: “I face this too”", help: "0 switches this kind of activity off." },
  trending_weight_room_opened: { label: "Trending weight: Room opened", help: "0 switches this kind of activity off." },
  trending_weight_solution: { label: "Trending weight: Solution proposed", help: "0 switches this kind of activity off." },
};

export const SETTING_ORDER = Object.keys(SETTING_DEFAULTS);

// ---- Skills and interests lists (admin-editable) ------------------------------------------------

export type PickKind = "skill" | "interest";
export type PickListResult = { ok: true } | { ok: false; reason: "not_admin" | "bad_name" | "not_found" };

const pickTable = (kind: PickKind) => (kind === "skill" ? schema.skills : schema.interests);

/** Adds an option people can pick during onboarding. Admins only. */
export async function addPickOption(db: Db, adminId: string, kind: PickKind, rawName: string): Promise<PickListResult> {
  if (!(await isAdmin(db, adminId))) return { ok: false, reason: "not_admin" };
  const name = rawName.trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 40) return { ok: false, reason: "bad_name" };
  const table = pickTable(kind);
  const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${table.sortOrder}), -1)` }).from(table);
  await db.insert(table).values({ name, sortOrder: Number(max) + 1 }).onConflictDoNothing();
  return { ok: true };
}

/** Removes an option; people who picked it simply lose that pick. Admins only. */
export async function removePickOption(db: Db, adminId: string, kind: PickKind, id: string): Promise<PickListResult> {
  if (!(await isAdmin(db, adminId))) return { ok: false, reason: "not_admin" };
  if (!isUuid(id)) return { ok: false, reason: "not_found" };
  const table = pickTable(kind);
  const rows = await db.delete(table).where(eq(table.id, id)).returning({ id: table.id });
  return rows.length ? { ok: true } : { ok: false, reason: "not_found" };
}
