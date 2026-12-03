"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  getUnreadChatCount,
  listChatOverview,
  listDirectMessages,
  searchPeopleForChat,
  sendDirectMessage,
  type ChatOverview,
  type ChatPerson,
  type DirectMessageView,
  type SendDirectMessageResult,
} from "@/core/chats";
import { listMessages, postMessage, type MessageView } from "@/core/rooms";
import { getSignedInUser, requireUser } from "@/server/auth";
import { getDb } from "@/server/db";

const OVERLAP_MS = 5_000;

export async function unreadChatCountAction(): Promise<number | null> {
  const user = await getSignedInUser();
  if (!user) return null;
  return getUnreadChatCount(await getDb(), user.id);
}

export async function chatOverviewAction(): Promise<ChatOverview | null> {
  const user = await getSignedInUser();
  if (!user) return null;
  return listChatOverview(await getDb(), user.id);
}

export async function searchChatPeopleAction(query: string): Promise<ChatPerson[]> {
  const user = await getSignedInUser();
  if (!user) return [];
  return searchPeopleForChat(await getDb(), user.id, query);
}

export async function newDirectMessagesAction(
  peerId: string,
  afterIso: string | null,
): Promise<DirectMessageView[] | null> {
  const user = await getSignedInUser();
  if (!user) return null;
  const res = await listDirectMessages(await getDb(), user.id, peerId, {
    since: afterIso ? new Date(new Date(afterIso).getTime() - OVERLAP_MS) : undefined,
  });
  return res?.messages ?? null;
}

export async function sendDirectMessageAction(peerId: string, body: string): Promise<SendDirectMessageResult> {
  const user = await requireUser(`/chat?dm=${peerId}`);
  const result = await sendDirectMessage(await getDb(), user.id, peerId, body);
  if (result.ok) {
    revalidatePath("/chat");
  }
  return result;
}

export async function newClanRoomMessagesAction(
  roomId: string,
  afterIso: string | null,
): Promise<MessageView[] | null> {
  const user = await getSignedInUser();
  if (!user) return null;
  return listMessages(await getDb(), user.id, roomId, {
    since: afterIso ? new Date(new Date(afterIso).getTime() - OVERLAP_MS) : undefined,
  });
}

export async function sendClanRoomMessageAction(
  roomId: string,
  body: string,
): Promise<{ ok: true; message: MessageView } | { ok: false; error: string }> {
  const user = await requireUser(`/chat?room=${roomId}`);
  const result = await postMessage(await getDb(), user.id, roomId, body);
  if (!result.ok && result.error === "not_found") redirect("/chat");
  if (result.ok) {
    revalidatePath("/chat");
  }
  return result;
}
