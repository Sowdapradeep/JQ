"use server";

import { and, desc, ilike, isNull, or } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { schema } from "@/core/db";
import { listMessages, openRoom, postMessage, type MessageView } from "@/core/rooms";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { communityChanged } from "@/server/cached";

const { problems } = schema;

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

export type ClanProblemOption = {
  id: string;
  title: string;
  whoExperiences: string;
  impact: string;
};

/** Search public problems by keyword (or list the latest 10 when empty) for Clan pickers. */
export async function searchProblemsForClanAction(rawQuery: string): Promise<ClanProblemOption[]> {
  const q = rawQuery.trim();
  const db = await getDb();
  const where = q
    ? and(
        isNull(problems.hiddenAt),
        or(ilike(problems.title, `%${q}%`), ilike(problems.whoExperiences, `%${q}%`), ilike(problems.description, `%${q}%`)),
      )
    : isNull(problems.hiddenAt);

  return db
    .select({
      id: problems.id,
      title: problems.title,
      whoExperiences: problems.whoExperiences,
      impact: problems.impact,
    })
    .from(problems)
    .where(where)
    .orderBy(desc(problems.createdAt), desc(problems.id))
    .limit(10);
}

/** From an existing Clan page: Owner adds an existing Problem statement and opens its Room. */
export async function addProblemToClanAction(
  clanId: string,
  clanSlug: string,
  problemId: string,
): Promise<{ ok: boolean; error: string | null }> {
  if (!problemId) return { ok: false, error: "Pick a problem first." };
  communityChanged();
  const user = await requireUser(`/clans/${clanSlug}`);
  const result = await openRoom(await getDb(), user.id, clanId, problemId);
  refresh();
  if (result.ok || result.reason === "already_open") {
    return { ok: true, error: null };
  }
  return {
    ok: false,
    error: result.reason === "not_owner" ? "Only the Clan's Owner can add a problem." : "That Clan or Problem is no longer available.",
  };
}
