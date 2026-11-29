# 24: Treasury and badges

**What to build:** User and Clan profiles have a Treasury section listing Problems solved, Starred Survivor wins, Solutions proposed and completed Treasure Hunt jobs. Starred Survivor wins are the main badge; plain Survivor wins are listed as "solutions proposed".

**Blocked by:** 18, 23

**Status:** done

- [x] Treasury derived per user and per Clan (not stored by hand)
- [x] Main badge counts Starred Survivor wins; plain Survivor wins shown as solutions proposed
- [x] Completed Treasure Hunt jobs listed
- [x] Domain tests cover: counts for user and Clan, updates when stars change

Spec: `.scratch/connectify-v1/spec.md`

## Comments

- `src/core/treasury.ts`, derived from data; Treasury panel on profiles and Clan pages. Tests: `treasury.test.ts`.
