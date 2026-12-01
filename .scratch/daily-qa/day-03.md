# Day 3 — 29-11-2026 — build tested 0.1.2, released 0.1.3

**The team grew from 8 to 28 user personas** (see `team.md`): 20 new people from different departments and backgrounds — students, a farmer, an NGO coordinator, a ward officer, a journalist, a shopkeeper, a nurse, a teacher, a founder, a retired teacher, a blind tester, a homemaker, a delivery rider, a developer, a researcher, an organiser, a CSR manager, a lawyer, a migrant worker and a 16-year-old. Each used the real app on their own device and network (phone, tablet, 1280×720 office screen, desktop; slow 3G for the farmer and the rider; dark mode for the nurse; keyboard only for the blind tester).

## Phase 1–2: the 20 new personas

| ID | Persona | What they did | What they found | Score |
|---|---|---|---|---|
| U9 | Kavya, engineering student | Found 5 #technology problems for her project; searched; proposed a solution and became a listed Survivor; checked her profile | Works end to end; solutions show on her profile | **8** |
| U10 | Murugan, farmer (slow 3G, Tamil) | Opened pages on 3G; posted a farm problem in few words; posted in Tamil; looked for the word guide | Tamil posts and tags work, but **the whole app was English** (F5); home page took 21 s on 3G in the *development* server (re-measure on production) | **4** |
| U11 | Fatima, NGO coordinator | Posted a ₹20,000 Precious Problem; found it listed | **No verified mark on the Precious Problem page** (B22) | **7** |
| U12 | Mr. Rajan, ward officer (1280×720) | Chennai-only Validated (3) and Latest (11); opened one to judge if he can act | Place filter helps; **no evidence he can download or print, no way to contact the people** (F3) | **6** |
| U13 | Ananya, journalist | Compared numbers feed vs page (13 = 13); exact date on hover; copied a link | Numbers consistent and quotable | **8** |
| U14 | Ramesh, shop owner | Got a duplicate suggestion while typing; posted in 1.6 s | Fast and helpful | **9** |
| U15 | Sister Mary, nurse (dark mode) | Accessibility check of the form and a problem in dark mode; looked for privacy guidance | Dark mode clean; **no reminder not to post patient details** (B19) | **7** |
| U16 | Mr. Joseph, teacher | Created a class Clan, opened a Room, added 3 tasks | All works; **no way to invite students** (F10) | **7** |
| U17 | Arjun, founder | Searched "water" (9), read related problems | **No trend over time** for demand (F12) | **6** |
| U18 | Lakshmi, retired teacher (tablet) | Read a problem; 150% text; looked up status words | Fits at 150%; 20 small text runs; **"Open" not explained** (fixed) | **7** |
| U19 | Vikram, blind tester (keyboard) | Headings and landmarks on 3 pages; "I face this too" by keyboard | One h1, logical order, named navs; **result not announced** (B18) | **7** |
| U20 | Selvi, homemaker | Posted a water problem, shared to WhatsApp, got notified when a neighbour faced it | Works as she expects | **8** |
| U21 | Imran, delivery rider (patchy network) | Post form on 3G (2.2 s); network dropped while posting; checked thumb reach | **Pressing Post offline wiped everything he typed** (B16, P1); "I face this too" two screens down (B21) | **4** |
| U22 | Priya, developer | Checked 40 home-page links (all OK); browser errors on 8 pages (none); missing-page status | Clean; missing problem still answers 200 (B8) | **8** |
| U23 | Dr. Meena, researcher | Earth counts (44+10+41 = 95) vs network (95) | Consistent; **no export** (F11) | **6** |
| U24 | Karthik, organiser | Posted; read the Validated meter (0/10, 0/3); WhatsApp share | Clear goal, easy to mobilise | **8** |
| U25 | Ms. Nair, CSR manager | Browsed rewards; checked the NGO's Treasury | Track record visible; can't fund others' problems (F13) | **7** |
| U26 | Adv. Suresh, lawyer | Looked for terms and privacy | **No Terms or Privacy page at all** (B17, P1) | **4** |
| U27 | Ravi Kumar, migrant worker (Hindi) | Posted and searched in Hindi | Both work; **buttons all English** (F5) | **5** |
| U28 | Diya, 16 | Age guidance; what strangers see; reporting a person | Email hidden, Report on profiles; **no age guidance** (B20) | **6** |

Average of the 20 new personas: **6.6 / 10**. The original eight verified their Day 2 features: F4 problems near me (India 33 trending, Kenya 1) and F6 the word guide (10 words) — both FIXED.

**Rejected after re-checking (my script read pages too early or on slow 3G):** search "students" found 0 (really 9), Chennai home showed 0 (really 11), no Related section (it's there), 0 Report buttons (really 3), Tamil post couldn't pick Madurai (it's in the list; timed out on 3G), 2 contrast failures (0 after the fade-in).

## Phase 2b: feature round (28 voters)

| Feature | Votes (cumulative) | Decision |
|---|---|---|
| **F5 Tamil & Hindi** | **5** — U3, U6, U10, U20, U27 | **Built today** (core journey) |
| F3 Send the evidence to officials | 3 — U8, U12, U24 | Next |
| F10 Invite people to a Clan by link | 3 — U16, U24, U28 | Next |
| F11 Export data (CSV) | 3 — U12, U13, U23 | Next |
| F8 Keep my draft if the connection drops | 2 — U5, U21 | **Built today** (it is the fix for B16) |
| F12 Trend over time · F2b email digest | 2 each | Backlog |
| F13 Fund problems directly | 1 — U25 | Backlog |

## Phase 3–6: developer output

Date: 29-11-2026 · New build: **0.1.3**

1. **Issues received:** 29 raw findings → 13 after merging → 6 rejected → **7 real bugs** (B16–B22) + 1 quick win (status words) + 2 features (F5, F8).
2. **Fixed today:**
   - B16 (P1, data loss, D1): Post while offline kept nothing → offline guard + draft autosave (F8): text stays, draft comes back after a closed tab, cleared after posting.
   - B17 (P1, D1+D2): `/privacy` and `/terms` in plain words, describing what the app really stores and shows; linked from the footer and sign-in. *Needs a lawyer's review and a contact address before launch.*
   - B18 (D1): "You face this too." is announced to screen readers.
   - B19 (D1): reminder under Description not to include names, phone numbers, addresses or health details.
   - B20 (D1): age guidance at sign-in (13+, under 18 with a parent's or teacher's knowledge).
   - B21 (D1): "I face this too ↓" shortcut at the top of every problem (459 px instead of 1,568 px on a phone).
   - B22 (D2): verified mark next to the poster of a Precious Problem.
   - Word guide: Open, Being solved, Solved.
3. **New feature F5:** language switcher English · தமிழ் · हिन्दी (top bar, phone menu, footer), applied before first paint, remembered; ~100 strings of the core journey translated (menu, feeds, place picker, problem cards, the whole post form including server error messages, the problem page actions, share). Files: `src/i18n/strings.ts`, `src/i18n/t.tsx`, `head-scripts.ts`, 10 components. *Translations should be checked by native speakers.*
4. **Deferred:** B8 real 404s; B9 Content-Security-Policy; production 3G measurement for U10; F3/F10/F11 (next by votes).
5. **Tests:** 162/162 unit; 40/40 browser journeys; 8/8 Day 3 fixes verified; production build OK.
6. **Known risks:** pages render in English first and switch after hydration if the language script is blocked; translations cover the core journey only.

## Daily summary

| Personas | Real bugs found | Fixed + verified | Rejected | Features built | Avg satisfaction |
|---|---|---|---|---|---|
| 28 (20 new) | 7 (2 × P1) | 7 | 6 | F5 Tamil & Hindi, F8 draft autosave | **6.6** for the new 20 (Day 2: 7.0 for the original 8) |

**Tomorrow's focus (Day 4):** re-verify with the new personas (U10, U21, U26, U27 scored lowest); F3/F10/F11 tie at 3 votes — the developers pick F10 invite links (smallest, helps teachers, organisers and students); measure 3G on the production build; B8 and B9.
