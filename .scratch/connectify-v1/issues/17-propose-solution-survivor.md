# 17: Propose a Solution and become a Survivor

**What to build:** A user proposes a finished Solution to a Problem with text, links and attachments, optionally on behalf of their Clan or straight from the Clan's Room. The proposer (person or Clan) becomes a Survivor, and the Problem page lists its Survivors.

**Blocked by:** 04, 14

**Status:** done

- [x] Solution form with text, links, attachments and optional Clan (must be a member)
- [x] "Propose solution" action available inside a Problem Room
- [x] Proposer (or Clan) becomes a Survivor of the Problem
- [x] Problem page lists Solutions and Survivors; Solved Problems still accept Solutions
- [x] Proposing a Solution counts as Trending activity
- [x] Domain tests cover: create, Clan option membership check, Survivor recorded

Spec: `.scratch/connectify-v1/spec.md`

## Comments

- `src/core/solutions.ts`. The Solution form takes text, links, optional Clan and files (uploaded to `/problems/[id]/solutions/[sid]/files/upload` right after the Solution is saved). "Propose a solution" in Problem Rooms opens the form with that Clan picked. Tests: `solutions.test.ts`, `e2e/solutions.spec.ts`.
