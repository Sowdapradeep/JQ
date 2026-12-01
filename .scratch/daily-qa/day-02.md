# Day 2 — 29-11-2026 — build tested 0.1.1, released 0.1.2

New tasks for every persona (not Day 1's script), on the same test database (Day 1's posts and Clans still there). Desktop 1366×820 and Pixel 7.

## Phase 1–2: user reports

### U1 — First-time user (desktop today)
1. Tasks: clicked "Share your problem" signed out; signed up from there; opened For you; tried to learn what "Validated" means; used Back twice; opened the site again in the same session; signed out.
2. Bugs: none.
3. UX: signing up from "Share your problem" lands straight on the post form (good). For you explains itself. Jargon still unexplained in place → F6.
4. Performance: second visit in the session has no intro (fast).
5. Feature ideas: problems near me (F4); a plain-word guide (F6).
6. Day 1 fixes: B1 FIXED, B5 FIXED.
7. Satisfaction: **7/10** (+1) — faster, and posting now says what happens next.

### U2 — Power user (phone today)
1. Tasks: posted then moved the problem to Chennai; Universe search for #water; Synapse look on a phone; Earth view card; followed a poster; Treasure Hunt.
2. Bugs: **B11 (P1) — every person's profile page crashed** ("Try again" screen), so following people was impossible. Root cause: the page sent its whole text bundle, which includes two small functions, to the Follow button.
3. UX: Universe and Earth work on a phone; the look picker fits (356 px on 412 px).
4. Performance: —
5. Feature ideas: filter by my city (F4); email digest (F2b).
6. Day 1 fixes: —
7. Satisfaction: **6/10** (−2) — a crash on profiles.

### U3 — Elderly user (desktop, dark mode, 150% zoom)
1. Tasks: switched to dark mode; read Trending and Clans in dark mode; read a problem at 150%; read an error message; measured the main buttons and tags.
2. Bugs: **B12 — dark mode contrast**: white text on the bright dark-theme orange (people-face-this pill, Clan tile).
3. UX: tags were 11 px text (B10, still open from Day 1); "I face this too" 48 px tall (good); errors are plain sentences; 150% zoom fits.
4. Performance: —
5. Feature ideas: only my town (F4); Tamil/Hindi (F5).
6. Day 1 fixes: B2 FIXED (light mode).
7. Satisfaction: **6/10** (+1).

### U4 — Impatient user (phone)
1. Tasks: first open; four next pages; Back + Forward; posted on the phone; searched.
2. Bugs: none.
3. UX: —
4. Performance: first open 3.2 s (intro, once); next pages **0.3–1.2 s** (were 2–3 s); Back + Forward 0.44 s; posting 1.7 s; search 0.55 s.
5. Feature ideas: jump to what's near me (F4).
6. Day 1 fixes: B1 FIXED.
7. Satisfaction: **8/10** (+3) — the slowness is gone after the first page.

### U5 — Edge-case tester
1. Tasks: saved an edit with every field empty; 5,200-character description; two Clans with the same name; broken page number in a feed address; unknown Universe look; 1,000-character search; deleted a problem then opened its old link.
2. Bugs: deleted problem's old link answers HTTP 200 with "not found" (B8, known).
3. UX: all four errors shown at once; description stops at 5,000; duplicate Clan refused politely ("A Clan with this or a very similar name already exists."); broken addresses fall back safely.
4. Performance: —
5. Feature ideas: keep my draft if the connection drops (F8).
6. Day 1 fixes: B3 FIXED.
7. Satisfaction: **8/10** (+1).

### U6 — Accessibility (phone)
1. Tasks: axe checks on four pages at phone size; form errors linked to fields; reduced motion; Ctrl+K focus trap (desktop).
2. Bugs: none — **0 violations on all four pages**.
3. UX: `aria-invalid` and `aria-describedby` on fields; focus stays inside Ctrl+K and Escape closes it; no intro with reduced motion.
4. Performance: —
5. Feature ideas: Tamil/Hindi (F5); plain-word guide (F6).
6. Day 1 fixes: B2 FIXED, B6 FIXED.
7. Satisfaction: **8/10** (+2).

### U7 — Security & privacy
1. Tasks: test sign-in on the production site; headers on error pages and file routes; another Clan's Room, task board and files by address; six posts in a row; session cookie lifetime.
2. Bugs: **B13 — no posting limit** (6 posts in 9 s accepted). First check reported a private Room "visible": re-checked, **rejected** (R5) — chat, tasks and files all show "not found" and no private text leaks.
3. UX: —
4. Notes: test sign-in refused on production (404, no cookie); headers on every response incl. 404 and file routes; session cookie ends when the browser closes.
5. Feature ideas: support a problem without showing my name (F9).
6. Day 1 fixes: B4 FIXED, B7 FIXED.
7. Satisfaction: **7/10** (+1).

### U8 — Product thinker
1. Tasks: waited for a notification after someone faced my problem; looked for my own problems in one place; read For you and Treasure Hunt.
2. Bugs: **no notification when someone faces my problem** (became F2a); own problems not reachable from my profile (B14).
3. UX: For you and Treasure Hunt explain themselves.
4. Performance: —
5. Feature ideas: filter by city (F4); send evidence to officials (F3).
6. Day 1 fixes: B5/F1 FIXED (share works).
7. Satisfaction: **6/10** (=).

## Phase 2b: feature round

Votes this round: **F4 Problems near me — 5** (U1, U2, U3, U4, U8) · F6 plain-word guide — 2 (U1, U6) · F5 Tamil/Hindi — 2 (U3, U6) · F2b email digest — 1 · F3 evidence for officials — 1 · F8 draft autosave — 1 · F9 anonymous support — 1.
Built: **F4** (top vote, the day's one major feature) and **F6** (small quick win). Full board: `feature-board.md`.

## Phase 3–6: developer output

Date: 29-11-2026 · New build: **0.1.2**

1. **Issues received:** 16 raw → 11 after merging → 5 rejected after re-checking (R5 private Room, R6 sign-out header, R7 two `main` areas, R8 Back button test error, R9 tag "0 px" measured mid-animation) → **6 real**: B11, B12, B13, B14, plus B10 continued and the missing notification (F2a).
2. **Fixed today:**
   - B11 (P1, D2): profile pages send only the three label strings to the Follow button (`people/[id]/page.tsx`); new browser test `e2e/people.spec.ts`.
   - B12 (D1): orange areas use the theme's text colour (white in light, dark in dark mode) across 8 files.
   - B10 (D1): tags 12.5 px text, 28 px tall (`problem-card.tsx`).
   - B13 (D2): posting limit 10 per hour per person, clear message, typed text kept (`problem-rules.ts`, `problems.ts`, test).
   - B14 (D1): "My problems and public profile" on the profile page (`profile/page.tsx`).
   - F2a (D2): `problem_faced` and `problem_validated` notifications, once each, switchable in preferences (`notifications.ts`, `contributions.ts`, tests).
3. **New features:** F4 problems near me (D2 core filter for Latest / Validated / Trending + cache; D1 "Problems in" picker remembered in a cookie, `?in=` links; files `places.ts`, `problems.ts`, `trending.ts`, `cached.ts`, `server/area.ts`, `feed/area-picker.tsx`, `feed/area-bar.tsx`, 3 pages; tests in `places.test.ts`, `e2e/near-me.spec.ts`). F6 plain-word guide (`pages.ts`, `methodology/page.tsx`, link in `feed.tsx`).
4. **Deferred:** B8 real 404 status (P3); B9 Content-Security-Policy (P2); F5 Tamil/Hindi (next major feature).
5. **Tests:** unit **162/162**; browser **40/40** (the final run caught B15: the place picker gave no sign while loading, fixed and re-run); Day 2 fixes 5/5 verified; Day 1 fixes 7/7 still FIXED; production build OK.
6. **Known risks:** the place cookie remembers a choice for a year (cleared by choosing Anywhere); pages after the first use 10-problem limit per hour — real users posting more need an admin setting later.

## Daily summary

| Real bugs found | Fixed + verified | Rejected after checking | Features built | Avg satisfaction |
|---|---|---|---|---|
| 7 (1 × P1) | 7 | 5 | F4 near me (5 votes), F6 word guide, F2a support notifications | **7.0 / 10** (Day 1: 6.1) |

**Tomorrow's focus (Day 3):** F5 Tamil/Hindi is next by votes (large, may span two days); B9 Content-Security-Policy; B8 real 404s; verify F4/F6/F2a with the personas who asked for them.
