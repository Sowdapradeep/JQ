# 12: Clans and membership

**What to build:** Any user can create a Clan and becomes its Owner. Clans have a public page with members. Users request to join; the Owner approves or rejects; the Owner can remove Members; Members can leave.

**Blocked by:** 01

**Status:** done

- [x] Create a Clan (name, description, avatar); creator is Owner
- [x] Public Clan page lists the Owner and Members
- [x] Join request, then Owner approves or rejects
- [x] Owner removes a Member; Member leaves
- [x] Only the Owner can approve, reject or remove
- [x] Domain tests cover: roles, request/approve/reject, remove, leave, permission refusals

Spec: `.scratch/connectify-v1/spec.md`

## Comments

- Done. Pages: `/clans` (all Clans, A–Z), `/clans/new` (signed-in only), `/clans/<slug>` (public). The profile page lists "Your Clans". Header has a Clans link.
- Data: `clans` (slug unique, owner_id) and `clan_members` (clan, user, status pending|active). The Owner is whoever `clans.owner_id` says; there is no separate role column, so ownership has one source of truth. The Owner also has an active membership row so "members of" and "Clans of" are one query each.
- Join request = pending row; approve → active; reject / remove / leave delete the row. Withdrawing a request uses the same "leave" action. The Owner cannot leave or be removed (ownership transfer is out of scope).
- Owner-only actions check `clans.owner_id` first and return `not_owner`; unknown Clans and non-pending/non-member targets return `not_found`.
- Slug = the tag normaliser applied to the name, so names differing only in case, spacing or punctuation are one Clan ("A Clan with this or a very similar name already exists."). The slug `new` is reserved because `/clans/new` is the create page.
- Avatar is an **https image link** for now (http would be blocked as mixed content). Uploads arrive with ticket 04's storage; the form hint says so.
- Tests: 11 core tests (`src/core/clans.test.ts`) and one browser journey: create (with a refused short name), appear in the list, request to join, Owner approves, Member leaves (`e2e/clans.spec.ts`).
- For ticket 13: create the General room inside `createClan`'s transaction, and backfill existing Clans in the migration.

- Avatar upload (promised in the ticket 12 plan once file storage existed): the Owner uploads a PNG, JPEG, WebP or GIF up to 2 MB from the Clan page (`setClanAvatar`, routes under `/clans/[slug]/avatar`); the link field stays as an alternative. Tests: `clans.test.ts` ("Clan avatar upload") and `e2e/clans.spec.ts`.
