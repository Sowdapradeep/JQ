# Bug tracker — daily QA loop

Status: `open` · `fixed` (shipped, not yet re-verified) · `verified` (re-tested by the personas) · `rejected` (not a bug after checking) · `deferred`.
Priority: P0 crash/data loss/security · P1 major feature broken · P2 UX problem · P3 enhancement.

| ID | P | Title | Found by | Day found | Status | Owner | Notes |
|---|---|---|---|---|---|---|---|
| B1 | P1 | Intro holds every page back 2–4 s, on every reload | U1, U4 | 1 | verified | D1 | Now once per browser session. Undo: remove the sessionStorage check in `src/features/shell/head-scripts.ts`. |
| B2 | P2 | Text contrast below WCAG AA (orange buttons 3.46:1, Validated badge 4.22:1, footer 3.49:1, Clan tiles, faded labels) | U6 | 1 | verified | D1 | 0 axe contrast failures on 5 key pages. |
| B3 | P2 | Going offline: taps fail with no message | U5 | 1 | verified | D1 | Offline notice for the whole app. |
| B4 | P2 | Security headers missing (frame, nosniff, referrer, permissions, HSTS) | U7 | 1 | verified | D2 | Full Content-Security-Policy still to do (needs nonces) → B9. |
| B5 | P2 | After posting, no "what next"; no way to share a problem | U1, U8 | 1 | verified | D1 | Day 1 feature: Share (system share sheet / WhatsApp / copy link) + "Your problem is live" note. |
| B6 | P3 | Universe page has no main heading for screen readers | U6 | 1 | verified | D1 | |
| B7 | P3 | Admin page header flashes for non-admins before "not found" | U7 | 1 | verified | D2 | |
| B8 | P3 | "Not found" pages answer HTTP 200, not 404 (unknown problem, admin for non-admins) | U5, U7 | 1 | open | D2 | Streaming sends the page shell first. Plan: check existence before the shell (Day 2). |
| B9 | P2 | No Content-Security-Policy | U7 | 1 | open | D2 | Needs nonces for the inline theme/intro/JSON-LD scripts. |
| B10 | P2 | Many tap targets under 44 px and text at 10–11 px (Trending: 224 small targets, ~150 text runs under 13 px) | U3 | 1 | partly fixed | D1 | Day 2: tags 12.5 px / 28 px. Meta lines and mono labels still small. |
| B11 | P1 | Profile pages crash ("Try again"); follow impossible | U2 | 2 | verified | D2 | Page sent functions to a browser component. Test added. |
| B12 | P2 | Dark-mode contrast on orange (white on bright orange 2.85:1) | U3 | 2 | verified | D1 | |
| B13 | P2 | No posting limit (6 posts in 9 s) | U7 | 2 | verified | D2 | 10/hour/person. Consider an admin setting. |
| B14 | P2 | Own problems not reachable from my profile | U8 | 2 | verified | D1 | |
| B15 | P2 | "Problems in" picker gave no sign while the list loads | regression run | 2 | verified | D1 | Shows "Loading…". |
| B16 | P1 | Pressing Post offline wipes everything typed (data loss) | U21 | 3 | verified | D1 | Offline guard + draft autosave (F8). |
| B17 | P1 | No Privacy or Terms pages | U26 | 3 | verified | D1+D2 | Lawyer review + contact address before launch. |
| B18 | P2 | "You face this too." not announced to screen readers | U19 | 3 | verified | D1 | |
| B19 | P2 | No reminder not to post personal or health details | U15 | 3 | verified | D1 | |
| B20 | P2 | No age guidance for under-18s | U28 | 3 | verified | D1 | |
| B21 | P2 | "I face this too" 1,568 px down on phones | U21 | 3 | verified | D1 | Shortcut at the top. |
| B22 | P3 | No verified mark on Precious Problems | U11, U25 | 3 | verified | D2 | |
| R10–R15 | — | Search, Chennai list, Related, Report buttons, Madurai, contrast | Day 3 personas | 3 | rejected | — | Read too early / slow 3G. |
| R5 | — | Private Room visible to outsider | U7 | 2 | rejected | — | Re-checked: "not found", no private text. |
| R6–R9 | — | Sign-out header, two mains, Back-button error, 0 px tags | U1, U3 | 2 | rejected | — | Script timing, not app bugs. |
| R1 | — | Double-click "Post problem" creates copies | U4 | 1 | rejected | — | Only 1 problem created; the test counted the title 3 times in the page. |
| R2 | — | Ctrl+K quick search missing | U2 | 1 | rejected | — | It opens; test looked for it wrongly. |
| R3 | — | Phone menu has no links | U1 | 1 | rejected | — | All 9 links present. |
| R4 | — | Notifications visible after sign-out | U7 | 1 | rejected | — | Redirects to sign-in. |

## Feature requests (one major feature per day, stability first)

| ID | Idea | Asked by | Status |
|---|---|---|---|
| F1 | Share a problem (WhatsApp / link / share sheet) | U8 | shipped Day 1 |
| F2 | Email or push alerts ("someone faces your problem", "a solution was proposed") | U8 | proposed for Day 2 |
| F3 | "Send the evidence" page for a Validated problem (officials, press, PDF/link) | U8 | backlog |
| F4 | Filter feeds by my city / country | U8 | backlog |
| F5 | Tamil and Hindi | U3, U6 | backlog |
| F6 | Plain-word guide to Clan, Room, Survivor, Treasury, Precious Problem | U1, U3 | backlog |

## Day 5 (independent agents)

| ID | Sev | Bug | Found by | Status | Owner | Notes |
|---|---|---|---|---|---|---|
| B40 | P0 (test env) | Test server crashed twice ("Map maximum size exceeded") | U9, U20, U29, U30 | fixed (env) | D2 | React's dev-only async debug tracking overflows under heavy load; not in production builds. Test server now auto-restarts. |
| B41 | P1 | Tamil/Hindi: most of the problem page stayed English (headings, Star, Survivor, Solved when, Try it) | U10, U20, U27 | fixed | D1 | ~45 new strings; problem page and solution cards wrapped. |
| B42 | P1 (tool) | Language click "did nothing"; radio cards and welcome checkboxes timed out | U10, U12, U15, U20, U29 | fixed (tool) | D2 | Tool clicked before the page was interactive and clicked hidden inputs instead of their labels. App works for people. |
| B43 | P2 (tool) | Fill failed on desktop problem page; signin crashed reading the page mid-redirect | U9, U21 | fixed (tool) | D2 | Fields now awaited up to 10 s. |
| B44 | P2 | Home landing headlines not translated | U27 | open | D1 | Styled split headlines in `src/config/landing.ts`; needs a careful pass. |
| B45 | P3 | Chennai filter lists India-wide problems, page says "India" | U12 | by design, wording open | D1 | Country-wide problems also happen in Chennai; label should say "Across India (includes Chennai)". |
| B46 | P2 | Room chat "Message" box not fillable by the tool | U9 | to check | D2 | |
