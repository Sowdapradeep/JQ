# 01: Sign in and see your profile

**What to build:** A visitor can sign in with Google or GitHub, lands on their own basic profile page (name, avatar), and can sign out. This first tracer bullet also stands up the whole stack (Next.js web app, Supabase database and auth, the core domain module and the three test seams) so every later ticket has a working path from screen to database.

**Blocked by:** None (can start immediately)

**Status:** done

- [ ] Sign in with Google works end to end and creates a user record on first sign-in
- [ ] Sign in with GitHub works end to end
- [x] Signed-in user sees their profile page; signed-out users are sent to sign-in for protected pages
- [x] Sign out works
- [x] Core domain module exists; screens call it and hold no business rules
- [x] Test seam 1 ready: domain tests run against a real local test database, reset between tests, with at least one passing test (user created on first sign-in)
- [x] Test seam 3 ready: one browser end-to-end test signs in (test auth) and sees the profile
- [x] Pages work at phone width

Spec: `.scratch/connectify-v1/spec.md`

## Comments

**2026-11-14 — implemented.** Sign-in flow, user upsert, profile, sign-out, proxy redirect, core module and all three test seams are in place. Domain tests use PGlite (real PostgreSQL, in memory) because Docker isn't available; browser tests run on desktop and phone sizes with a test-only sign-in.

Google and GitHub sign-in are built but **not yet verified live**: they need the Supabase project and OAuth apps from `docs/setup.md`. Tick the first two boxes after signing in for real once.

- Real Google and GitHub sign-in are built (`/auth/callback`) but can only be ticked once the team's Supabase project and OAuth apps are set up (needs the team's Supabase keys; see `docs/setup.md`).
