# 25: Reports and admin queue

**What to build:** Users report Problems, Solutions, comments, chat messages, Precious Problems and users. Admins review an admin queue and can hide content, warn, suspend a user, or remove verified status. Hidden content disappears from feeds, search, related Problems and Treasury.

**Blocked by:** 07, 13, 17, 22

**Status:** done

- [x] Report button on each content type and on profiles, with a reason
- [x] Admin queue lists open reports; admins resolve them
- [x] Actions: hide content, warn, suspend user, remove verified status
- [x] Hidden content excluded everywhere (feeds, search, related Problems, Treasury)
- [x] Suspended users cannot post
- [x] Domain tests cover: report, each action, hidden exclusion, suspended user refused

Spec: `.scratch/connectify-v1/spec.md`

## Comments

- `src/core/moderation.ts`: reports, admin queue (`/admin/reports`), hide/warn/suspend/unverify/dismiss. `hidden_at` filters in every read; suspended people refused in every core function that creates content. Tests: `moderation.test.ts`.
