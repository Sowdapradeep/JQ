# Changelog — daily builds

## 0.1.3 — Day 3 (29-11-2026) — team grows to 28 personas

**New (from the Day 3 feature round)**
- F5 Tamil and Hindi (5 votes): language switcher English · தமிழ் · हिन्दी in the top bar, phone menu and footer; applied before first paint and remembered; the core journey translated (menu, feeds, place picker, cards, the post form with its error messages, problem actions, share). (D1)
- F8 Keep my draft: the post form saves as you type and brings it back after a closed tab or lost connection; cleared after posting. (D1)
- Privacy and Terms pages in plain words, linked from the footer and sign-in. (D1 + D2)

**Fixed**
- B16 (P1) Pressing Post offline lost everything typed. (D1)
- B17 (P1) No Privacy or Terms pages. (D1 + D2)
- B18 "You face this too." now announced to screen readers. (D1)
- B19 Reminder not to post names, phone numbers, addresses or health details. (D1)
- B20 Age guidance at sign-in. (D1)
- B21 "I face this too ↓" shortcut at the top of every problem (phones). (D1)
- B22 Verified mark on Precious Problems. (D2)
- Word guide: Open, Being solved, Solved. (D1)

**Tests**
- 162/162 unit tests (one timed out during a machine stall; re-run alone 9/9 in 12 s), 40/40 browser journeys, 8/8 Day 3 fixes verified, Day 2 features verified by the personas who asked for them, typecheck, lint and production build OK.

## 0.1.2 — Day 2 (29-11-2026)

**New (from the Day 2 feature round)**
- F4 Problems near me (5 votes): "Problems in" picker on Latest, Trending and Validated; a city shows its own problems plus its country's; remembered between feeds; shareable `?in=` links; shows "Loading…" while the list changes. (D1 + D2)
- F6 Words we use: plain-word guide on the rules page, linked from every feed. (D1)
- F2a Support notifications: "X faces your problem too" (once per person) and "Your problem is now Validated" (once); can be switched off. (D2)

**Fixed**
- B11 (P1) Profile pages crashed; following people was impossible. (D2)
- B12 Dark-mode contrast on orange areas. (D1)
- B10 Tags 12.5 px and 28 px tall (were 11 px). (D1)
- B13 Posting limit: 10 problems an hour per person, with a clear message. (D2)
- B14 "My problems and public profile" link on the profile page. (D1)

**Tests**
- New: `e2e/people.spec.ts`, `e2e/near-me.spec.ts`, 3 notification tests, posting-limit test, 3 place-filter tests.
- Results: 162/162 unit tests, 40/40 browser journeys, 5/5 Day 2 fixes verified, 7/7 Day 1 fixes still FIXED, typecheck, lint and production build OK.

## 0.1.1 — Day 1 (29-11-2026)

**New**
- Share a problem: system share sheet on phones, WhatsApp, and copy link (`src/features/problems/share-button.tsx`). (D1, F1)
- "Your problem is live" note right after posting, explaining what happens next; the marker is removed from the address so shared links stay clean (`src/features/problems/posted-note.tsx`, `problems/actions.ts`, `problems/[id]/page.tsx`). (D1, B5)
- Offline notice for the whole app (`src/features/shell/offline-notice.tsx`, `src/app/layout.tsx`). (D1, B3)

**Faster**
- The intro plays once per browser session instead of on every load: pages are usable about 2 s sooner (`src/features/shell/head-scripts.ts`). (D1, B1)
- In-memory cache for shared community data, cleared by every action that changes it (`src/server/cached.ts` + actions). Production pages 15–60 ms. *(shipped just before Day 1)*

**Accessibility**
- Colours pass WCAG AA: deeper orange (`--brand` #cf4316), dark text on the dark-theme orange, deeper Validated green (#0f7352), brighter footer text, Clan tiles, problem labels (`globals.css`, `app-shell.tsx`, `clans/page.tsx`, `problems/[id]/page.tsx`). (D1, B2)
- Universe page has a heading for screen readers (`src/app/universe/page.tsx`). (D1, B6)

**Security**
- Headers on every response: X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, HSTS in production (`next.config.ts`). (D2, B4)
- Admin page header only renders after the admin check (`admin/page.tsx`). (D2, B7)

**Tests**
- Browser tests no longer pick up `.env.local` (`playwright.config.ts`); join-request steps wait for the save (`e2e/room-tools.spec.ts`, `e2e/rooms.spec.ts`); the post test checks the new note and clean address (`e2e/problems.spec.ts`).
- Results: 155/155 unit tests, 36/36 browser journeys, 7/7 Day 1 fixes verified, typecheck and lint clean, production build OK.

## 0.1.4 — Day 5 (29 Nov 2026)

- Problem Timeline on every problem page (posted, first face, first story, Validated, Clans, fixes, star milestones, Solved) — owner idea #9.
- People who say "I face this too" after a fix exists are invited to try it (F14).
- Tamil and Hindi across the problem page and solution cards; language picker on the welcome step (F22).
- Post form: the country and city dropdowns have their own names ("Which country?", "Which city or area?") so screen readers and phones reach them.
