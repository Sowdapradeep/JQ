# 28: Sample data loader

**What to build:** The team can load 50 to 100 realistic sample Problems (with tags, embeddings and some Contributions) for private testing and launch, and run it again safely.

**Blocked by:** 08

**Status:** done

- [x] Loader creates 50 to 100 realistic Problems across varied tags, authored by sample users
- [x] Embeddings generated so related Problems work
- [x] Running it twice does not create duplicates
- [x] Sample data can be removed in one step

Spec: `.scratch/connectify-v1/spec.md`

## Comments

- `src/core/sample-data` + `npm run sample-data -- load | remove | embed`. 60 Problems by 14 sample people, some Validated, some with Solutions and stars. Tests: `sample-data.test.ts`.
