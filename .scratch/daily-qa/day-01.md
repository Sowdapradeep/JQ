# Day 1 — 29-11-2026 — build tested 0.1.0, released 0.1.1

Every finding below was observed by driving the real app in a real browser (Edge, desktop 1366×820 and Pixel 7 phone), on a copy of the local database with the 60 sample problems. Measurements are on the development server unless marked.

## Phase 1–2: user reports

### U1 — First-time user (phone)
1. Tasks: opened the home page cold; read the first screen; found sign-in; signed up and onboarded; read the rules; looked for jargon; posted a first problem; looked for next steps; opened the phone menu; found my profile; reloaded a page.
2. Bugs: none blocking.
3. UX: the intro held the first page for 3.6 s and played again on reload (4.0 s) → B1. After posting, nothing said what happens next → B5. Home page uses Clan, Room, Validated, Universe before explaining them → F6.
4. Performance: sign-up + onboarding 2.3 s; posting 3.5 s.
5. Suggestions: a one-line explanation of "I face this too → Validated" after posting.
6. Yesterday's fixes: — (first day)
7. Satisfaction: **6/10** — everything works, but every load waits for the intro and the first post ends in silence.

### U2 — Power user (desktop)
1. Tasks: posted two problems; Ctrl+K search; "I face this too" with a story; commented; proposed a solution; followed a tag; created a Clan; opened a Room for my problem; chatted; added a task; checked notifications; searched my own new post; looked for it on Latest.
2. Bugs: none (three steps first failed because I picked my own problem; authors can't face their own problem — correct behaviour).
3. UX: none major.
4. Performance: new posts appear in search and Latest immediately (the cache clears on every change).
5. Suggestions: email/push when my problem gets support → F2.
6. Yesterday's fixes: —
7. Satisfaction: **8/10** — the whole journey from post to Room to tasks works.

### U3 — Non-technical / elderly user (phone)
1. Tasks: read Home, Trending, Clans and a problem; looked up "Clan" and "Survivor"; looked for Tamil/Hindi; zoomed text to 200%.
2. Bugs: none.
3. UX: Trending has about 150 text runs under 13 px (10–11 px tags and labels) and 224 tap targets under 44 px → B10. English only → F5. "Survivor" isn't explained where it's used → F6.
4. Performance: —
5. Suggestions: bigger tags and buttons; a language switch.
6. Yesterday's fixes: —
7. Satisfaction: **5/10** — readable at 200% zoom, but small print and small buttons everywhere.

### U4 — Impatient user (desktop)
1. Tasks: opened 7 pages fresh; moved between pages inside the app; double-clicked "Post problem"; tapped "I face this too" five times fast.
2. Bugs: none — double-click made one problem, five fast taps didn't crash or corrupt.
3. UX: —
4. Performance: every page usable only after 2.1–3.0 s, almost all of it the intro (content is ready ~30 ms after the intro ends; same in production) → B1. In-app navigation 0.42 s.
5. Suggestions: show the intro once.
6. Yesterday's fixes: —
7. Satisfaction: **5/10** — the app is fast underneath; the intro makes every page feel slow.

### U5 — Edge-case tester (desktop)
1. Tasks: empty problem form; 500-character title; title with `<script>`, quotes, emoji and Tamil; tags with spaces/capitals/symbols/Tamil; search with `%`, `' OR 1=1 --`, `<b>`, `_`; Clan search with symbols; unknown and malformed problem addresses; went offline and tapped "I face this too"; 3000-character comment.
2. Bugs: offline taps fail silently → B3. Unknown problems answer HTTP 200 with a "not found" page → B8.
3. UX: validation messages are clear and all shown at once; the title field stops at 120 characters; HTML is shown as text (safe); tags normalised to `#public-transport`, `#bus`, `#தண்ணீர்`.
4. Performance: —
5. Suggestions: —
6. Yesterday's fixes: —
7. Satisfaction: **7/10** — robust input handling; one silent failure.

### U6 — Accessibility & language user (desktop)
1. Tasks: axe WCAG A/AA scan of Home, Trending, Post a problem, Clans, Sign in and a problem page; keyboard-only navigation; skip link; Universe for screen readers; language.
2. Bugs: colour contrast fails on every page (white on orange 3.46:1, Validated badge 4.22:1, footer 3.49:1) → B2. Universe has no main heading → B6.
3. UX: keyboard order is logical and every stop has a visible focus ring; the skip link is the first Tab stop.
4. Performance: —
5. Suggestions: Tamil/Hindi → F5.
6. Yesterday's fixes: —
7. Satisfaction: **6/10** — good keyboard support, failing contrast.

### U7 — Security & privacy-minded user (desktop)
1. Tasks: checked response headers; session cookie; admin area as a normal user; someone else's Rooms; editing someone else's problem by URL; private pages after sign-out; public pages for personal data; location privacy.
2. Bugs: no security headers → B4 (and no CSP → B9). The admin header flashed before "not found" → B7.
3. UX: —
4. Performance: —
5. Notes: session cookie is httpOnly and SameSite=Lax; admin and edit pages refuse others; Rooms are hidden from non-members; no emails in public pages; locations are cities only.
6. Yesterday's fixes: —
7. Satisfaction: **6/10** — access rules are solid; browser-level protections were missing.

### U8 — Product thinker (desktop)
1. Tasks: tried to share a problem; looked for email/push alerts; looked for a way to send evidence to an official; looked for a city filter; checked Solved status and solution stars; compared with alternatives.
2. Bugs: none.
3. UX: —
4. Performance: —
5. Suggestions: Share (F1, shipped), alerts (F2), evidence for officials (F3), city filter (F4). Competitors: Reddit/X give reach without proof; Change.org gives signatures without teams; FixMyStreet gives location without solvers. Connectify's proof + teams + solutions is the unique part.
6. Yesterday's fixes: —
7. Satisfaction: **6/10** — strong core idea; nothing brings people back or takes the proof outside the app.

## Phase 3–6: developer output

Date: 29-11-2026 · New build: **0.1.1**

1. **Issues received:** 18 raw findings → 14 after merging duplicates → 4 rejected as not bugs after re-checking (R1–R4) → **10 real issues** (B1–B10) + 6 feature ideas.
2. **Fixed today:** B1 (D1), B2 (D1), B3 (D1), B4 (D2), B5 (D1, includes feature F1 Share), B6 (D1), B7 (D2). Files: see `changelog.md`.
3. **Deferred:** B8 soft 404 (P3, Day 2: check existence before streaming); B9 Content-Security-Policy (P2, Day 2: nonces); B10 small text and tap targets (P2, Day 2–3: tag chips and meta first).
4. **New improvement:** Share a problem (F1).
5. **Tests:** 155/155 unit · 36/36 browser journeys (2 failed after the change and were fixed: the test now uses the clean address and only visible text) · 7/7 fixes re-verified FIXED · typecheck and lint clean · production build OK.
6. **Known risks for tomorrow:** the deeper orange slightly changes the look (check you like it); the intro now plays once per session (your call); the Share link points at whatever address the site runs on (set `NEXT_PUBLIC_SITE_URL` for production).

## Daily summary

| Bugs found | Fixed + verified | Rejected | Open | Avg satisfaction |
|---|---|---|---|---|
| 10 real (+4 rejected) | 7 | 4 | 3 (B8, B9, B10) | **6.1 / 10** |

**Tomorrow's focus (Day 2):** B10 bigger text and tap targets for U3/U4; B9 Content-Security-Policy; B8 real 404s; feature F2 (email alerts: "someone faces your problem too"); re-verify all of today's fixes.
