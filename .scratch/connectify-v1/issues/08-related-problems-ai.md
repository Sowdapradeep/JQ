# 08: Related Problems (AI)

**What to build:** Each Problem page lists related Problems with a similarity score, found by meaning even when worded differently. Problems are embedded when created or edited.

**Blocked by:** 03

**Status:** done

- [x] Embedding provider interface (text in, vector out); real provider wired for the app
- [x] Predictable stand-in provider used in tests (test seam 2)
- [x] Problems are embedded on create and edit; vectors stored with pgvector
- [x] Problem page shows the top related Problems above a minimum score, with the score
- [x] Minimum score is a setting
- [x] Domain tests (with stand-in) cover: related list order, minimum score cut-off, edit re-embeds

Spec: `.scratch/connectify-v1/spec.md`

## Comments

- Embedding provider interface in `src/core/embeddings.ts`: built-in word matcher (no key, deterministic) and Voyage AI in `src/server/ai.ts` when `VOYAGE_API_KEY` is set; `conceptEmbeddings` is the test stand-in. Vectors in pgvector (`problem_embeddings`, HNSW cosine) tagged with their model. Embedded after create/edit via `after()`. Setting `related_min_score` (default 18, tuned on the sample data; raise to ~50 with a real model). Tests: `src/core/similarity.test.ts`.
