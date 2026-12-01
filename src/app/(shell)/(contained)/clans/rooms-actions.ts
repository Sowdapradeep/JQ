"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { listMessages, openRoom, postMessage, type MessageView } from "@/core/rooms";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { communityChanged } from "@/server/cached";

export type SendResult = { ok: true; message: MessageView } | { ok: false; error: string };

export async function postMessageAction(roomId: string, returnTo: string, body: string): Promise<SendResult> {
  const user = await requireUser(returnTo);
  const result = await postMessage(await getDb(), user.id, roomId, body);
  if (!result.ok && result.error === "not_found") redirect("/clans");
  return result;
}

/**
 * Live updates: what was said after the last message the browser has. The window starts a little
 * before that message, because a message stamped slightly earlier can commit slightly later; the
 * browser drops the duplicates by id. Null means no access any more.
 */
const OVERLAP_MS = 5_000;
export async function newMessagesAction(roomId: string, after: { createdAt: string; id: string } | null): Promise<MessageView[] | null> {
  const user = await requireUser("/clans");
  return listMessages(await getDb(), user.id, roomId, {
    since: after ? new Date(new Date(after.createdAt).getTime() - OVERLAP_MS) : undefined,
  });
}

export type OpenRoomState = { error: string | null };

/** From a Problem page: the Owner picks one of their Clans to work on it. */
export async function openRoomAction(problemId: string, prev: OpenRoomState, formData: FormData): Promise<OpenRoomState> {
  communityChanged(); // public feeds and counts will show this change on the next load
  const user = await requireUser(`/problems/${problemId}`);
  const result = await openRoom(await getDb(), user.id, String(formData.get("clanId") ?? ""), problemId);
  if (result.ok) redirect(`/clans/${result.room.clanSlug}/rooms/${result.room.id}`);
  if (result.reason === "already_open") redirect(`/clans/${result.clanSlug}/rooms/${result.roomId}`);
  refresh();
  return { error: result.reason === "not_owner" ? "Only the Clan's Owner can open a Room." : "That Clan or Problem is no longer there." };
}
