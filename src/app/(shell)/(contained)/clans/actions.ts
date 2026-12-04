"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import {
  approveJoin,
  createClan,
  leaveClan,
  rejectJoin,
  removeMember,
  requestToJoin,
  type ClanActionResult,
  type ClanInput,
  type ClanRefusal,
} from "@/core/clans";
import { openRoom } from "@/core/rooms";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import type { FormState } from "../problems/actions";
import { communityChanged } from "@/server/cached";

export async function createClanAction(prev: FormState, formData: FormData): Promise<FormState> {
  communityChanged(); // public feeds and counts will show this change on the next load
  const user = await requireUser("/clans/new");
  const get = (k: string) => String(formData.get(k) ?? "");
  const values = { name: get("name"), domain: get("domain"), description: get("description"), avatarUrl: get("avatarUrl") };
  const db = await getDb();
  const result = await createClan(db, user.id, values satisfies ClanInput);
  if (!result.ok) return { errors: result.errors, values, attempt: prev.attempt + 1 };

  const problemId = get("problemId").trim();
  if (problemId) {
    await openRoom(db, user.id, result.clan.id, problemId);
  }
  redirect(`/clans/${result.clan.slug}`);
}

/** Membership buttons on a Clan page. Each re-renders the page; a refusal shows as a message. */
export type MembershipState = { message: string | null };

const MESSAGES: Record<ClanRefusal, string> = {
  not_found: "That Clan or request is no longer there.",
  not_owner: "Only the Clan's Owner can do that.",
  already_in: "You're already in this Clan.",
  already_requested: "You've already asked to join.",
  not_member: "You're not in this Clan.",
  owner_cannot_leave: "The Owner can't leave their own Clan.",
};

async function finish(result: ClanActionResult): Promise<MembershipState> {
  refresh();
  return { message: result.ok ? null : MESSAGES[result.reason] };
}

export async function requestToJoinAction(clanId: string, slug: string): Promise<MembershipState> {
  communityChanged(); // public feeds and counts will show this change on the next load
  const user = await requireUser(`/clans/${slug}`);
  return finish(await requestToJoin(await getDb(), user.id, clanId));
}

export async function leaveClanAction(clanId: string, slug: string): Promise<MembershipState> {
  communityChanged(); // public feeds and counts will show this change on the next load
  const user = await requireUser(`/clans/${slug}`);
  return finish(await leaveClan(await getDb(), user.id, clanId));
}

export async function approveJoinAction(clanId: string, slug: string, userId: string): Promise<MembershipState> {
  communityChanged(); // public feeds and counts will show this change on the next load
  const user = await requireUser(`/clans/${slug}`);
  return finish(await approveJoin(await getDb(), user.id, clanId, userId));
}

export async function rejectJoinAction(clanId: string, slug: string, userId: string): Promise<MembershipState> {
  communityChanged(); // public feeds and counts will show this change on the next load
  const user = await requireUser(`/clans/${slug}`);
  return finish(await rejectJoin(await getDb(), user.id, clanId, userId));
}

export async function removeMemberAction(clanId: string, slug: string, userId: string): Promise<MembershipState> {
  communityChanged(); // public feeds and counts will show this change on the next load
  const user = await requireUser(`/clans/${slug}`);
  return finish(await removeMember(await getDb(), user.id, clanId, userId));
}
