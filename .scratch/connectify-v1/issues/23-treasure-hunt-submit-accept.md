# 23: Treasure Hunt: submit, accept, reassign

**What to build:** The assignee submits finished work; the poster alone accepts it (completed) or sends it back. After a missed deadline the poster can reassign to another applicant or reopen. Community stars show on the submission as a quality signal only. Each step sends a notification.

**Blocked by:** 20, 22

**Status:** done

- [x] Lifecycle: assigned to submitted to completed, or submitted back to assigned (sent back)
- [x] After the deadline passes, poster can reassign (new assignee and deadline) or reopen to open
- [x] Only the poster can accept or send back
- [x] Stars on the submission are shown but do not change status
- [x] Notifications: application received, assigned, submitted, accepted, sent back
- [x] Domain tests cover: every transition, illegal transitions refused, deadline rule
- [x] Browser test: verified account posts, assigns, assignee submits, poster accepts

Spec: `.scratch/connectify-v1/spec.md`

## Comments

- Submit, accept, send back, reassign and reopen after the deadline in `src/core/treasure-hunt.ts`, with notifications. Tests: `treasure-hunt.test.ts`; browser journey `e2e/treasure-hunt.spec.ts`.
