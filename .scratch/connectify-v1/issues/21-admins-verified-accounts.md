# 21: Admins and verified accounts

**What to build:** Startup team members have an admin role. Admins can mark accounts as verified (companies, NGOs, known people) and remove verification. Verified accounts show a badge.

**Blocked by:** 01

**Status:** done

- [x] Admin role; admin pages hidden and refused for non-admins (enforced in the database)
- [x] Admin can verify and un-verify an account
- [x] Verified badge on profile
- [x] Domain tests cover: admin-only actions, verify/unverify

Spec: `.scratch/connectify-v1/spec.md`

## Comments

- Role and verification in `src/core/admin.ts`; every admin action checks the actor's role in the database; admin pages 404 for everyone else. First admin via `npm run admin -- grant <email>`. Same RLS note as ticket 13: browsers never reach the database directly, RLS is enabled with no policies on every table. Tests: `admin.test.ts`.
