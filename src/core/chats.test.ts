import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { approveJoin, createClan, requestToJoin } from "./clans";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { followUser } from "./follows";
import { getUnreadChatCount, listChatOverview, listDirectMessages, searchPeopleForChat, sendDirectMessage } from "./chats";
import { listRooms, postMessage } from "./rooms";
import { ensureUser, type User } from "./users";

let db: Db;
let close: () => Promise<void>;
let alice: User;
let bob: User;
let carol: User;

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  alice = await ensureUser(db, { authId: "test|alice", name: "Alice Johnson" });
  bob = await ensureUser(db, { authId: "test|bob", name: "Bob Kumar" });
  carol = await ensureUser(db, { authId: "test|carol", name: "Carol Patel" });
});

afterEach(async () => {
  await close();
});

describe("chats (friends, colleagues, and clans)", () => {
  it("lists friends, shared-clan colleagues, clan rooms, and direct messages", async () => {
    await followUser(db, alice.id, bob.id);

    const clanRes = await createClan(db, alice.id, { name: "Transit Builders", description: "Transit group" });
    if (!clanRes.ok) throw new Error("expected clan");
    await requestToJoin(db, carol.id, clanRes.clan.id);
    await approveJoin(db, alice.id, clanRes.clan.id, carol.id);

    const rooms = await listRooms(db, alice.id, clanRes.clan.id);
    if (!rooms || rooms.length === 0) throw new Error("expected General room");
    await postMessage(db, carol.id, rooms[0].id, "Hey team, checking bus timings today");

    const sent = await sendDirectMessage(db, bob.id, alice.id, "Hi Alice, are you free to review?");
    expect(sent.ok).toBe(true);

    const overview = await listChatOverview(db, alice.id);
    expect(overview.totalUnread).toBe(1);
    expect(await getUnreadChatCount(db, alice.id)).toBe(1);
    expect(overview.friends.map((f) => f.person.id)).toContain(bob.id);
    expect(overview.colleagues.map((c) => c.person.id)).toContain(carol.id);
    expect(overview.colleagues.find((c) => c.person.id === carol.id)?.clans[0].name).toBe("Transit Builders");
    expect(overview.clanRooms[0].lastMessage?.body).toBe("Hey team, checking bus timings today");
    expect(overview.threads[0].peer.id).toBe(bob.id);
    expect(overview.threads[0].unreadCount).toBe(1);

    const convo = await listDirectMessages(db, alice.id, bob.id);
    expect(convo?.messages.map((m) => m.body)).toEqual(["Hi Alice, are you free to review?"]);

    const afterRead = await listChatOverview(db, alice.id);
    expect(afterRead.totalUnread).toBe(0);
    expect(await getUnreadChatCount(db, alice.id)).toBe(0);
  });

  it("rejects empty or self direct messages and supports people search", async () => {
    const empty = await sendDirectMessage(db, alice.id, bob.id, "   ");
    expect(empty.ok).toBe(false);

    const selfMsg = await sendDirectMessage(db, alice.id, alice.id, "hello");
    expect(selfMsg.ok).toBe(false);

    const results = await searchPeopleForChat(db, alice.id, "Carol");
    expect(results.map((r) => r.id)).toContain(carol.id);
    expect(results.map((r) => r.id)).not.toContain(alice.id);
  });
});
