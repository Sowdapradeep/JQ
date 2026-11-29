import { asc, eq } from "drizzle-orm";
import { schema, type Db } from "./db";
import { isAdmin } from "./admin";

/**
 * Private testing (story 93): when the app runs invite-only, only invited emails and admins can
 * sign in. Whether it is invite-only is decided by the PRIVATE_BETA environment variable, so the
 * public launch is a config change, not a code change.
 */

const { invites, users } = schema;
const clean = (email: string) => email.trim().toLowerCase();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** May this person sign in? Always yes when not invite-only. */
export async function mayJoin(db: Db, email: string | null | undefined, inviteOnly: boolean): Promise<boolean> {
  if (!inviteOnly) return true;
  if (!email) return false;
  const e = clean(email);
  const [invited] = await db.select({ email: invites.email }).from(invites).where(eq(invites.email, e));
  if (invited) return true;
  const [admin] = await db.select({ role: users.role }).from(users).where(eq(users.email, e));
  return admin?.role === "admin";
}

export type InviteResult = { ok: true } | { ok: false; reason: "not_admin" | "bad_email" };

export async function addInvite(db: Db, adminId: string, rawEmail: string): Promise<InviteResult> {
  if (!(await isAdmin(db, adminId))) return { ok: false, reason: "not_admin" };
  const email = clean(rawEmail);
  if (!EMAIL.test(email)) return { ok: false, reason: "bad_email" };
  await db.insert(invites).values({ email, invitedBy: adminId }).onConflictDoNothing();
  return { ok: true };
}

export async function removeInvite(db: Db, adminId: string, rawEmail: string): Promise<InviteResult> {
  if (!(await isAdmin(db, adminId))) return { ok: false, reason: "not_admin" };
  await db.delete(invites).where(eq(invites.email, clean(rawEmail)));
  return { ok: true };
}

export async function listInvites(db: Db, adminId: string): Promise<string[] | null> {
  if (!(await isAdmin(db, adminId))) return null;
  return (await db.select({ email: invites.email }).from(invites).orderBy(asc(invites.email))).map((r) => r.email);
}
