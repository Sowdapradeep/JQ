# 22: Treasure Hunt: post, apply, assign

**What to build:** A verified account posts a Precious Problem (work description, reward amount and currency, attachments) shown in a separate Treasure Hunt tab with a note that payment happens outside the platform. Users or Clans apply; the poster assigns exactly one applicant with a deadline.

**Blocked by:** 12, 21

**Status:** done

- [x] Only verified accounts can create Precious Problems
- [x] Treasure Hunt tab lists Precious Problems; they never appear in the normal feed and have no "I face this too"
- [x] Reward shown with an off-platform payment note; no payment data stored
- [x] Users or Clans (by a member) apply
- [x] Poster assigns one application with a deadline; status becomes assigned
- [x] Domain tests cover: verified-only, one assignee, state open to assigned

Spec: `.scratch/connectify-v1/spec.md`

## Comments

- `src/core/treasure-hunt.ts` (verified-only posting, applications by people or Clans, one assignee with deadline). Screens under `/treasure-hunt`. Posters can attach files. Tests: `treasure-hunt.test.ts`, `gaps.test.ts`.
