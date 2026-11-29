# 26: AI flagging

**What to build:** New Problems, Solutions and comments are checked by an AI flagging service; suspicious items go into the admin queue with the reason. Nothing is removed automatically.

**Blocked by:** 25

**Status:** done

- [x] AI flagging interface (content in, flag and reason out); real provider wired for the app
- [x] Predictable stand-in used in tests
- [x] Flagged items appear in the admin queue marked as AI-flagged
- [x] Content stays visible until an admin acts
- [x] Domain tests (with stand-in) cover: flagged vs not flagged

Spec: `.scratch/connectify-v1/spec.md`

## Comments

- `src/core/flagging.ts` (FlagProvider, built-in rules = test stand-in); Claude flagger in `src/server/ai.ts` when `ANTHROPIC_API_KEY` is set (a decline goes to a person). Checks run after save; flags appear in the queue marked AI; nothing is hidden automatically. Tests: `flagging.test.ts`.
