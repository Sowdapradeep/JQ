"use server";

import { refresh } from "next/cache";
import { followTag, followUser, unfollowTag, unfollowUser } from "@/core/follows";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";

/** Follow or unfollow a person; `returnTo` is where sign-in sends them back. Bind the first two. */
export async function setFollowUserAction(userId: string, returnTo: string, follow: boolean): Promise<void> {
  const me = await requireUser(returnTo);
  const db = await getDb();
  if (follow) await followUser(db, me.id, userId);
  else await unfollowUser(db, me.id, userId);
  refresh();
}

export async function setFollowTagAction(tag: string, returnTo: string, follow: boolean): Promise<void> {
  const me = await requireUser(returnTo);
  const db = await getDb();
  if (follow) await followTag(db, me.id, tag);
  else await unfollowTag(db, me.id, tag);
  refresh();
}
