# 19: Search

**What to build:** One search bar finds Problems, Clans and people, matching by meaning as well as exact words.

**Blocked by:** 08, 12

**Status:** done

- [x] Search results grouped by Problems, Clans, people
- [x] Combines meaning-based (embeddings) and exact-word (full-text) matching
- [x] Domain tests (with stand-in) cover: exact-word hit, meaning-only hit, ranking blend

Spec: `.scratch/connectify-v1/spec.md`

## Comments

- `src/core/search.ts`: Postgres full-text (any word) plus meaning scores, blended 0.55/0.45; Clans and people by name. `/search` and "Search for …" in Ctrl+K. Tests live in `similarity.test.ts` (describe "search").
