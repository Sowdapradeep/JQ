# Connectify – Full-Stack Performance Optimization Report

**Live Deployment URL:** https://connectify-eta-five.vercel.app  
**Vercel Project:** `connectify` (`prj_Jb70pAha6ZusNekavZ2iCsfme4iA`, region: `hnd1` Tokyo)  
**Git Base Commit Prior to Optimizations:** `d8f9ba1` (`main` @ `Sowdapradeep/JQ`)

---

## 1. Existing Application Architecture

Connectify is a Next.js 16.4.6 (App Router + Turbopack + `cacheComponents: true` + Partial Prefetching) full-stack application backed by Supabase Auth (`@supabase/ssr`), PostgreSQL (Supabase Transaction/Session Pooler via `postgres` + `drizzle-orm` in production, PGlite for local/E2E tests), and Tailwind CSS v4.

- **Routing & Shell:**
  - `src/proxy.ts` refreshes auth claims on requests and redirects unauthenticated visitors away from protected paths.
  - `src/app/layout.tsx` configures Google Fonts (`DM_Sans`, `Epilogue`, `Instrument_Serif`, `IBM_Plex_Mono`), inline theme/language/intro initialization scripts, and `Preloader`.
  - `src/app/(landing)/layout.tsx` and `src/app/(shell)/layout.tsx` wrap pages with `OnboardingGate`, `SiteNav`, `SiteFooter`, and (on landing) `SmoothScroll`.
- **Caching & Data Layer:**
  - Public data reads (`cachedLatest`, `cachedTrending`, `cachedValidated`, `cachedClans`, `cachedAreaOptions`, `cachedUniverseGraph`) use Next.js `"use cache"` with `cacheLife({ stale: 30, revalidate: 30, expire: 600 })` and tag `"community"` invalidated on mutations via `communityChanged()`.
  - Database schema is defined in `src/core/db/schema.ts` across 36 tables with Drizzle migrations in `drizzle/`.

---

## 2. Identified Performance Bottlenecks & Root Causes

### Critical Priority
1. **Supabase Session Pool Exhaustion (`EMAXCONNSESSION`) & Cross-Region DB Latency**
   - **Root Cause:** `DATABASE_URL` on Vercel pointed to port `5432` (Supabase Session Mode, capped at 15 total clients) while `src/server/db.ts` opened up to `max: 4` connections per serverless lambda (`idle_timeout: 20s`). Concurrent requests and callbacks hit `EMAXCONNSESSION: max clients reached in session mode`. Additionally, Vercel functions originally ran in Virginia (`iad1`) while Supabase Postgres resides in Tokyo (`ap-northeast-1`), adding ~180 ms network RTT per database query.
2. **Duplicate Per-Request Authentication & Signed-Out Auth Calls (`src/server/auth.ts`)**
   - **Root Cause:** `getSignedInUser()` was not wrapped in React `cache()`, causing `OnboardingGate`, `UserMenu`, and the page route component to call `supabase.auth.getUser()` (remote Auth HTTP round-trip) and `SELECT ... FROM users` **2–3 times per request**. Signed-out guests without any `sb-*` or `cx_test_auth` session cookie still constructed a Supabase SSR client.
3. **Unnecessary Client Server-Action Waterfalls & Heavy Polling (`src/features/shell/*`)**
   - **Root Cause:** `ChatButton` and `NotificationBell` unconditionally executed `chatOverviewAction()` and `bellAction()` `POST` Server Actions inside `useEffect` on every mount—even for signed-out guests—triggering duplicate `getUser()` checks and multi-table SQL joins (`listChatOverview` querying `clanMembers`, `directMessages`, `userFollows`, `rooms`, `messages`), then polling full overview/notification payloads every 30s.
4. **Oversized Landing `/` RSC Payload & Main-Thread Canvas/Physics Blocking (`src/app/(landing)/page.tsx`, `src/features/landing/home-sections.tsx`, `src/features/universe/universe-graph.tsx`)**
   - **Root Cause:** `/` fetched `cachedUniverseGraph()` (`UNIVERSE_DEFAULT_LIMIT = 300`, ~285+ nodes and hundreds of links) in both `HeroWithUniverse` and `StatementWithNumbers`, serializing the full graph JSON twice into the HTML response (~517.8 KB on seeded data) just to render a decorative hero backdrop and count 3 numbers (`problems`, `facing`, `clans`). Meanwhile, `UniverseGraphView` eagerly loaded `d3-force`, ran 260 synchronous physics ticks on mount, and recreated 5 full-viewport `createRadialGradient` nebula clouds plus a vignette on every animation frame.

### High Priority
5. **Heavy Translation Dictionary in Initial Client Bundle (`src/i18n/t.tsx`, `src/i18n/strings.ts`)**
   - **Root Cause:** Every client `<T>` and `useT()` call statically imported `TRANSLATIONS` (~45 KB of Tamil and Hindi strings), bundling non-English translation data into the critical JS loaded by English-default visitors across all routes.
6. **Inefficient `AreaBar` Aggregation (`src/server/cached.ts`, `src/core/universe.ts`)**
   - **Root Cause:** `cachedAreaOptions()` called `areaOptions(await getEarthProblems(db))`, which fetched up to 300 problems plus joins across `problem_tags`, `tags`, and `contributions` solely to count `country` and `place` rows for the `"Problems in"` dropdown.
7. **Missing Partial & Composite Database Indexes (`src/core/db/schema.ts`)**
   - **Root Cause:** Hot queries filtering `hidden_at IS NULL` (`problems`, `comments`, `solutions`), `read_at IS NULL` (`notifications`), active clan members (`clan_members`), and dual-side direct message inbox lookups (`direct_messages` by `sender_id` or `recipient_id`) lacked partial and composite ordering indexes.
8. **Sequential Route Waits & Bundled Map Libraries (`src/app/(shell)/(contained)/feed/page.tsx`, `src/app/universe/page.tsx`)**
   - **Root Cause:** `/feed` and `/problems` awaited `searchParams`, `readArea`, `getSignedInUser`, and feed/area queries sequentially; `/universe` statically imported both `UniverseGraphView` (`d3-force`) and `EarthView` (`d3-geo`, `topojson-client`, `world-atlas`).

### Medium Priority
9. **Continuous Idle `requestAnimationFrame` in Landing SmoothScroll (`src/features/landing/smooth-scroll.tsx`)**
   - **Root Cause:** `Lenis` ticked `requestAnimationFrame` unconditionally every frame even when the user was idle with no scroll input.
10. **Raw Unoptimized Raster Hero Images & Missing Static Asset Cache Headers (`src/features/page/page-hero.tsx`, `next.config.ts`)**
    - **Root Cause:** Non-SVG hero backdrops (`/images/hero-clans.jpg` 442 KB, `/images/hero-treasure.jpg` 376 KB) rendered via raw `<img>` tags rather than `next/image`, bypassing automatic AVIF/WebP optimization and responsive `sizes`. `/images/*` and `/avatars/*` lacked explicit long-lived `Cache-Control` headers.

---

## 3. Files Modified & Created

### Modified Files (25)
- `next.config.ts` — Enabled AVIF/WebP image formats and static asset cache headers for `/images/:path*` and `/avatars/:path*`.
- `src/server/auth.ts` — Added React `cache()` request deduplication and signed-out cookie fast-path.
- `src/server/db.ts` — Tuned Vercel serverless pool size (`max: 1`) and `idle_timeout` (`5s`). *(Committed in `d8f9ba1`)*
- `src/server/cached.ts` — Added `cachedLandingStats()`, `cachedHeroUniverseGraph()` (`limit: 55`), and switched `cachedAreaOptions()` to `getProblemAreaCounts()`.
- `src/core/universe.ts` — Added SQL-aggregated `getLandingStats()` and `getProblemAreaCounts()`.
- `src/core/places.ts` — Added `areaOptionsFromCounts()` avoiding per-row allocation when building picker options.
- `src/core/chats.ts` — Added lightweight `getUnreadChatCount()`.
- `src/core/db/schema.ts` — Added 9 partial and composite indexes across `problems`, `clan_members`, `comments`, `solutions`, `notifications`, and `direct_messages`.
- `drizzle/meta/_journal.json` — Registered migration `0025_perf_indexes`.
- `src/app/(landing)/page.tsx` — Switched hero to `cachedHeroUniverseGraph()`, stats to `cachedLandingStats()`, and parallelized feed/area reads.
- `src/features/landing/home-sections.tsx` — Switched `Hero` to lazy `HeroUniverse` and `Statement` to lightweight `LandingStats`.
- `src/features/landing/smooth-scroll.tsx` — Paused `Lenis` RAF loop after 1.2s of scroll inactivity and resumed cleanly on input events.
- `src/features/universe/universe-graph.tsx` — Cached static nebula + vignette backdrop to an offscreen `<canvas>`, paused loop on hidden tab (`visibilitychange`) + offscreen (`IntersectionObserver`), and reduced hero backdrop initial ticks (`180`).
- `src/app/universe/page.tsx` — Switched to code-split `LazyUniverseGraphView` and `LazyEarthView`.
- `src/app/(shell)/(contained)/feed/page.tsx` — Parallelized `searchParams`, `readArea`, `getSignedInUser`, `cachedAreaOptions`, and feed queries via `Promise.all`.
- `src/app/(shell)/(contained)/problems/page.tsx` — Parallelized `searchParams`, `readArea`, `cachedLatest`, and `cachedAreaOptions`.
- `src/features/page/page-hero.tsx` — Switched non-SVG backdrops to `next/image` (`fill`, `priority`, `sizes="100vw"`).
- `src/features/shell/app-shell.tsx` — Replaced unconditional client `ChatButton` + `NotificationBell` mounts with server-seeded `<AccountNavControls />` inside `<Suspense>`.
- `src/features/shell/user-menu.tsx` — Added `AccountNavControls` fetching unread notification & chat counts once on the server for signed-in users only.
- `src/features/shell/chat-button.tsx` — Removed mount Server Action fetch; lazy-loads overview only when opened and polls lightweight integer count every 45s when signed in.
- `src/features/shell/notification-bell.tsx` — Removed mount Server Action fetch; lazy-loads notification list on open and polls lightweight integer count every 45s.
- `src/app/(shell)/(contained)/chat/actions.ts` — Added `unreadChatCountAction()`.
- `src/app/(shell)/(contained)/notifications/actions.ts` — Added `bellUnreadCountAction()`.
- `src/i18n/t.tsx` — Lazy-loaded `./strings` translation dictionary on demand when `"ta"` or `"hi"` is active; memoized `useT()`.
- `src/core/universe.test.ts`, `src/core/chats.test.ts` — Added unit test coverage for `getLandingStats`, `getProblemAreaCounts`, and `getUnreadChatCount`.

### Created Files (4)
- `src/features/landing/hero-universe.tsx` — Dynamic `ssr: false` wrapper for the landing hero galaxy canvas.
- `src/features/universe/universe-views.tsx` — Code-split wrappers for `/universe` (`Network` vs `Earth` views).
- `drizzle/0025_perf_indexes.sql` — Safe additive `CREATE INDEX` migration.
- `drizzle/meta/0025_snapshot.json` — Drizzle schema snapshot.

---

## 4. Database Query & Index Improvements (`drizzle/0025_perf_indexes.sql`)

All 9 indexes are non-destructive `CREATE INDEX` additions tailored to existing `WHERE` + `ORDER BY` clauses:

1. `problems_visible_latest_idx` (`problems (created_at DESC, id DESC) WHERE hidden_at IS NULL`) — Accelerates Latest feed cursor pagination without scanning hidden rows.
2. `problems_visible_country_idx` (`problems (country, created_at DESC, id DESC) WHERE hidden_at IS NULL`) — Accelerates country-filtered feeds.
3. `problems_visible_place_idx` (`problems (place, created_at DESC, id DESC) WHERE hidden_at IS NULL`) — Accelerates city-filtered feeds.
4. `comments_visible_problem_recent_idx` (`comments (problem_id, created_at DESC, id DESC) WHERE hidden_at IS NULL`) — Accelerates the `ROW_NUMBER()` lateral/window preview query in `enrichProblemsForFeed()` and Problem pages.
5. `solutions_visible_problem_idx` (`solutions (problem_id) WHERE hidden_at IS NULL`) — Speeds solution counts across Problem cards and Feed posts.
6. `notifications_user_unread_idx` (`notifications (user_id) WHERE read_at IS NULL`) — Turns `unreadCount()` polling into a fast partial index scan.
7. `clan_members_clan_status_idx` (`clan_members (clan_id, status)`) — Accelerates `listClans()` active member counts and colleague discovery.
8. `direct_messages_sender_recent_idx` (`direct_messages (sender_id, created_at DESC, id DESC)`) — Accelerates DM thread history reads.
9. `direct_messages_recipient_recent_idx` (`direct_messages (recipient_id, created_at DESC, id DESC)`) — Accelerates inbox thread lookup alongside `direct_messages_inbox_idx`.

---

## 5. Before-and-After Performance Metrics

### Live Vercel Production Baseline (`https://connectify-eta-five.vercel.app`, seeded Supabase Postgres, measured prior to code optimizations)
| Route | Status | Response Time (ms) | HTML Bytes | Cache Header |
|---|---:|---:|---:|---|
| `/` | 200 | 2,424 ms | 517,860 B | `PRERENDER` |
| `/feed` | 200 | 1,431 ms | 325,446 B | `PRERENDER` |
| `/problems` | 200 | 1,615 ms | 369,903 B | `PRERENDER` |
| `/clans` | 200 | 1,377 ms | 167,635 B | `PRERENDER` |
| `/treasure-hunt` | 200 | 1,282 ms | 131,196 B | `PRERENDER` |
| `/universe` | 200 | 889 ms | 124,685 B | `PRERENDER` |
| `/sign-in` | 200 | 1,655 ms | 109,921 B | `PRERENDER` |

*(Note: `/` serialized 285 `"problem:"` node tokens twice via `Hero` and `Statement`, plus every signed-out page fired 2 extra client `POST` mount calls from `ChatButton` and `NotificationBell`.)*

### Post-Optimization Local Production Build (`next start -p 3199` against `.data/pglite` before production deploy)
| Route | Status | Response Time (ms) | HTML Bytes | Notes |
|---|---:|---:|---:|---|
| `/` | 200 | 1,253 ms *(cold first hit)* | 235,566 B | Duplicate `Statement` graph removed; hero capped at 55 problems + lazy-loaded |
| `/feed` | 200 | 303 ms | 115,358 B | Parallelized queries + 0 guest mount POSTs |
| `/problems` | 200 | 274 ms | 140,712 B | Parallelized `AreaBar` SQL aggregate |
| `/clans` | 200 | 248 ms | 120,101 B | Streaming `<ClanSearch>` + `<ClanList>` |
| `/treasure-hunt` | 200 | 238 ms | 107,137 B | Optimized `next/image` hero backdrop |
| `/universe` | 200 | 181 ms | 58,902 B | Code-split `Network` vs `Earth` views |
| `/sign-in` | 200 | 224 ms | 107,947 B | Zero auth DB queries for guests |

> **Measurement Note:** Because production deployment requires approval before pushing/deploying to Vercel, the post-optimization table reflects local `next start` with local `.data/pglite` (4 sample problems) rather than remote Supabase Postgres (seeded dataset). Re-measuring `https://connectify-eta-five.vercel.app` directly after deploying will provide direct remote apples-to-apples timings and Lighthouse Core Web Vitals.

### Build & Bundle Observations
- `npm run build` compiled all **49/49 routes** cleanly (`✓ Compiled successfully in 9.2s`, TypeScript in `3.5s`, static generation in `3.5s`).
- `d3-force`, `d3-geo`, `topojson-client` (`world-atlas`), and the non-English `src/i18n/strings.ts` dictionary (~45 KB) are code-split out of initial critical JS for English visitors and `/` landing loads.
- Largest shared client chunk after optimization: `228.8 KB` (framework/vendor bundle).

---

## 6. Testing & Verification Results

- **Unit & Integration Tests (`npx vitest run --maxWorkers=1`):**
  - **30/30 test files passed (181/181 tests passed)** against isolated PGlite DB with all 25 Drizzle migrations applied (including `0025_perf_indexes.sql`), covering `problems`, `clans`, `chats`, `feed`, `universe`, `notifications`, `trending`, `validation`, `users`, `profiles`, `comments`, `attachments`, `files`, `tasks`, `treasure-hunt`, `timeline`, `pulse`, and `flagging`.
- **Static Analysis & Build (`npm run typecheck`, `npm run lint`, `npm run build`):**
  - `tsc --noEmit` — **0 errors**
  - `eslint` — **0 errors, 0 warnings**
  - `next build` — **49/49 routes succeeded**
- **End-to-End Browser Tests (Playwright Desktop):**
  - `e2e/clans.spec.ts` — Passed (`49.9s`)
  - `e2e/feed.spec.ts` — Passed (`26.9s`)
  - `e2e/onboarding.spec.ts` — Passed (`21.2s`)
  - `e2e/i18n.spec.ts` — Initially failed due to `useSyncExternalStore` not bumping snapshot when the lazy translation dictionary loaded; fixed `snapshot()` in `src/i18n/t.tsx` to track `${lang}:${dictionary ? 1 : 0}`, then **passed** (`7.8s`).

---

## 7. Required Environment & Deployment Configuration Changes

1. **Apply Safe Index Migration to Production Supabase Postgres:**
   Run `node --env-file=.env.local ./node_modules/drizzle-kit/bin.cjs migrate` (after approval) to apply `drizzle/0025_perf_indexes.sql`.
2. **Use Supabase Transaction Pooler (`6543`) on Vercel:**
   In Vercel Project Settings → Environment Variables, update `DATABASE_URL` port from `:5432` (Session Mode, 15-client cap) to **`:6543`** (Transaction Mode Pooler, already configured with `prepare: false` in `src/server/db.ts`).
3. **Production Storage Bucket (Recommended):**
   Ensure `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_STORAGE_BUCKET=room-files` are set in Vercel Production environment variables so uploaded avatars, attachments, and room files persist outside ephemeral serverless storage.
4. **Vercel Function Region:**
   Already updated on project `prj_Jb70pAha6ZusNekavZ2iCsfme4iA` to `hnd1` (Tokyo) to co-locate with Supabase `ap-northeast-1`.

---

## 8. Remaining Limitations & Future Optimization Opportunities

1. **WebSockets / Supabase Realtime for Chat & Notifications:**
   `ChatWorkspace`, `ChatButton`, and `NotificationBell` currently poll cleanly on intervals (2.5s active conversation, 45s background badges). Replacing active-thread polling with Supabase Realtime channels or SSE would eliminate background polling traffic entirely.
2. **Pre-computed Validation / Activity Materialized Counts:**
   `validatedProblemIds()` currently aggregates `contributions` dynamically. Adding an indexed summary column or incremental trigger would remain scalable if contribution volume grows past tens of thousands of rows.
3. **Full Lighthouse / Real-User Core Web Vitals Audit:**
   Run Lighthouse against the live `https://connectify-eta-five.vercel.app` URL once this optimization commit and `0025_perf_indexes.sql` are deployed to verify remote LCP, INP, and CLS under throttled mobile profiles.
