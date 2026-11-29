# Connectify

Next.js 16 + Supabase. Next.js rules for agents: see `AGENTS.md` (read the bundled docs in `node_modules/next/dist/docs/` before using Next.js APIs).

## Commands

- `npm run dev` — run the app (needs `.env.local`, see `docs/setup.md`)
- `npm test` — domain tests (Vitest, real PostgreSQL via in-memory PGlite)
- `npm run test:e2e` — browser tests (Playwright; local PGlite DB + test-only sign-in, no Supabase needed)
- `npm run typecheck` · `npm run lint` · `npm run build`
- `npm run db:generate` after changing `src/core/db/schema.ts`; `npm run db:migrate` to apply to Supabase

## Architecture

- `src/core/` — all business rules. Plain functions taking `db: Db` first. No Next.js imports. **Main test seam**: tests call these against `createTestDb()`.
- `src/server/` — adapters: database connection, auth/session.
- `src/app/` — screens and routes; thin, call `src/core`. Route groups: `(landing)` home page, `(shell)` every other page (same floating nav and footer).
- `src/ui/` — design-system primitives (shadcn/Radix); `src/features/<area>/` — UI per area; `src/config/` — typed product copy. See `docs/frontend.md`.
- Pages that read the session must render it inside `<Suspense>` (Cache Components is on).
- Test seams (agreed): 1) core module vs real DB, 2) AI providers replaced by predictable stand-ins, 3) a few Playwright journeys.

## Agent skills

### Issue tracker

Issues and specs live as local markdown files under `.scratch/<feature-slug>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`, recorded as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root, created lazily. See `docs/agents/domain.md`.
