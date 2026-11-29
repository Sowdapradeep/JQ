import { eq } from "drizzle-orm";
import { schema, type Db } from "./db";

export type User = typeof schema.users.$inferSelect;

/** Who the auth provider says just signed in. */
export type SignInIdentity = {
  authId: string;
  name: string;
  email?: string | null;
  avatarUrl?: string | null;
};

/**
 * Called on every sign-in. Creates the user the first time; afterwards refreshes
 * name, email and avatar from the provider. Never creates a duplicate.
 */
export async function ensureUser(db: Db, identity: SignInIdentity): Promise<User> {
  const values = {
    authId: identity.authId,
    name: identity.name,
    email: identity.email ?? null,
    avatarUrl: identity.avatarUrl ?? null,
  };
  const [user] = await db
    .insert(schema.users)
    .values(values)
    .onConflictDoUpdate({
      target: schema.users.authId,
      set: { name: values.name, email: values.email, avatarUrl: values.avatarUrl, updatedAt: new Date() },
    })
    .returning();
  return user;
}

export async function getUserByAuthId(db: Db, authId: string): Promise<User | null> {
  const [user] = await db.select().from(schema.users).where(eq(schema.users.authId, authId));
  return user ?? null;
}

/** Shown wherever a suspended person tries to post. */
export const SUSPENDED_MESSAGE = "Your account is suspended, so you can't post right now.";

/** Suspended people can read but not post anything (set by an admin, see core/moderation.ts). */
export async function isSuspended(db: Db, userId: string): Promise<boolean> {
  const [row] = await db.select({ at: schema.users.suspendedAt }).from(schema.users).where(eq(schema.users.id, userId));
  return Boolean(row?.at);
}
