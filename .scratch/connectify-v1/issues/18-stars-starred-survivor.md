# 18: Stars and Starred Survivors

**What to build:** Anyone can star a Solution. Stars from people who face the Problem count as faced stars, others as normal stars. A Solution with at least 3 faced and 15 normal stars makes its Survivor a Starred Survivor, and the Problem shows Solved. The star glows brighter and changes colour as stars grow.

**Blocked by:** 06, 17

**Status:** done

- [x] One star per user per Solution; can be removed
- [x] Star kind decided when given: faced if the starrer has a Contribution on the Problem, else normal
- [x] Solution author and members of its Clan cannot star it
- [x] Settings hold starred_min_faced (3) and starred_min_normal (15)
- [x] Starred Survivor derived from star counts; Problem status Solved when any Solution qualifies
- [x] Star intensity level from total stars drives brightness and colour
- [x] Domain tests cover: faced vs normal, self/own-Clan refused, thresholds, Solved derivation, star removal un-solves

Spec: `.scratch/connectify-v1/spec.md`

## Comments

- Stars, faced/normal, own-Solution and own-Clan refusal, `starred_min_faced`/`starred_min_normal` settings, Solved derivation and intensity levels in `src/core/solutions.ts`; glowing star in `solutions.tsx`. Tests: `solutions.test.ts`.
