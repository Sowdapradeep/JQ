# 09: Duplicate warning while posting

**What to build:** While a user types a new Problem, similar existing Problems appear with a shortcut to open them and click "I face this too" instead of posting a duplicate.

**Blocked by:** 08

**Status:** done

- [x] Suggestions update as the title/description are typed (debounced)
- [x] Each suggestion links to the Problem and offers "I face this too"
- [x] User can ignore suggestions and post anyway
- [x] Domain tests (with stand-in) cover: similar Problems returned for draft text

Spec: `.scratch/connectify-v1/spec.md`

## Comments

- Debounced suggestions in `problem-form.tsx`, each linking to the Problem's "I face this too" section; posting is never blocked. Core: `similarToDraft`. Tests: `similarity.test.ts`.
