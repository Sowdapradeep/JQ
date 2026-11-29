# 14: Problem Rooms inside a Clan

**What to build:** A Clan Owner opens a Room for a Problem inside the Clan, so the Clan can work on many Problems separately. The Problem shows "Being solved" and lists the Clans working on it. Room chat works like the General room.

**Blocked by:** 03, 13

**Status:** done

- [x] Only the Owner can open a Room; at most one Room per Clan per Problem
- [x] Room has real-time chat, private to Clan members
- [x] Problem status derived: Being solved when any Clan has a Room for it (Open otherwise)
- [x] Problem page lists Clans working on it ("Clan X is also working on this")
- [x] Opening a Room counts as Trending activity
- [x] Domain tests cover: Owner-only, one-per-pair, status derivation, privacy

Spec: `.scratch/connectify-v1/spec.md`

## Comments

- Done together with ticket 13. The Owner opens a Room from the **Problem page** ("Work on this in your Clan" → pick a Clan → Open a Room); Clans that already have a Room for that Problem are not offered. The Clan page lists its Rooms for members.
- One Room per (Clan, Problem) is a unique index; a lost race reports the Room that won (`already_open` with its id). `openRoom` reuses the shared `ownerCheck` from `src/core/clan-access.ts`.
- A Problem Room is named after the Problem's *current* title (read with a join), so renaming the Problem renames the Room.
- Problem status is derived in `loadProblemViews`: `being_solved` if any Room exists for it, else `open`. Shown as a badge on cards and the Problem page. A later ticket adds `solved`.
- Opening a Room records `room_opened` activity; `trending_weight_room_opened = 2` was added to settings (seeded by migration). The Trending ranking itself was untouched, as ticket 11 promised.
- Tests: `src/core/rooms.test.ts` (Owner-only, one per pair, status flip, Clans working on it, Trending) and the journey in `e2e/rooms.spec.ts` (open a Room from the Problem page, see "Being solved" and the Clan's name, chat live).

- Added later: a Problem Room offers "Propose a solution", which opens the Problem with that Clan pre-picked in the solution form (ticket 17, `room-shell.tsx`).
