# 13: Clan General room chat

**What to build:** Every Clan gets a General room automatically. Members chat in it in real time; non-members cannot see it.

**Blocked by:** 12

**Status:** done

- [x] General room created automatically with each Clan (and for existing Clans)
- [x] Real-time messages appear for all members without refresh
- [x] Non-members cannot read or post (enforced in the core's membership join; database RLS policies deferred, see Comments)
- [x] Domain tests cover: General room auto-created, non-member refused
- [x] Browser test: two members chat in real time

Spec: `.scratch/connectify-v1/spec.md`

## Comments

- Done together with ticket 14 (one Room model). `rooms` (clan, kind general|problem, problem_id, name) and `messages` (room, author, body ≤ 2000, time). The General room is created inside `createClan`'s transaction; the migration backfilled one per existing Clan.
- **Privacy:** every Room read/write in `src/core/rooms.ts` joins the Room with the caller's *active* membership in one query (`visibleRooms`), so a non-member gets null / not_found exactly like a missing Room. Tested for list, read and post, and for signed-out visitors.
- **About the "row-level security" wording:** browsers never talk to the database in this app; all access goes through the server with the owner role, where RLS does not apply. Writing policies now would be untestable in PGlite (Supabase's `auth.uid()` does not exist there) and exercised by nothing. When a direct-to-database path arrives (Supabase Realtime subscriptions), add policies on `rooms`/`messages` keyed on `clan_members` and test them against a real Supabase project. RLS is *enabled* on both tables already, so a misconfigured direct role sees nothing rather than everything.
- **Live updates** are a polling stand-in for Supabase Realtime: the chat client asks every 2 s for messages after the newest one it has, with a 5 s overlap window (a message stamped slightly earlier can commit slightly later) and de-duplication by id. Your own message appears immediately. Swapping in a Realtime subscription touches only the `Chat` component.
- Tests: `src/core/rooms.test.ts` (General room, ordering, "after" cursor, validation, non-member refusals) and `e2e/rooms.spec.ts` (two browser sessions chat live; an outsider gets "not found"; signed-out visitors are sent to sign in).

- Added later: the Room pages use the site design with a Chat / Tasks / Files tab bar (`room-shell.tsx`); any chat message from someone else can be reported to the admin queue (ticket 25, `chat.tsx`); suspended members can still read but not post (`postMessage` checks `isSuspended`; test "suspended members" in `rooms.test.ts`).
