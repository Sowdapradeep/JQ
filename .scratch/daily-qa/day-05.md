# Day 5 — independent agents (29 Nov 2026, 22:08–23:10 IST)

**First day where every user was a separate AI agent** with its own instructions, its own browser profile and no access to the code or database. 15 personas, in 3 waves, each decided for itself what to do.

## Community, end of the hour (Pulse)

76 people · 113 problems · 339 "I face this too" · 15 Validated · 3 being solved · 0 Solved · 25 fixes · 6 Clans · 1 paid job done.
Since 22:00: 13 new problems (Tamil, Hindi and English), ~6 new fixes, Mr Rajan (ward officer) posted 2 official fixes, Fatima posted a ₹35,000 Treasure Hunt job, Ravi Kumar started the Clan "Mazdoor Saathi". Post-by-post timelines: `day-05/timelines.md`.

## Scores (average 6.0 / 10)

| Persona | Score | In one line |
|---|---|---|
| U30 Rahul (IT) | 7 | Posted IRCTC 502 problem; fix on pension site; bad-link validation fine |
| U9 Kavya (student) | 2 → 7 | Lost first session to the outage; second session: 2 fixes, 1 star, 1 post |
| U20 Selvi (homemaker) | 5 | Ration-shop post; Tamil "did nothing" (tool, fixed) |
| U10 Murugan (farmer) | 4 | Tamil borewell post; Tamil not kept (tool, fixed); slow 3G |
| U29 Nithya (designer) | 6 | Women's-safety bus post; radio card unselectable (tool, fixed) |
| U27 Ravi Kumar (migrant) | 5 | Hindi post, new Clan; problem page mostly English (fixed) |
| U11 Fatima (NGO) | 7 | ₹35,000 job; wants deadline + link job to problem |
| U12 Mr Rajan (ward officer) | 4 → better | Blocked at onboarding (tool, fixed); then 2 official fixes |
| U15 Sister Mary (nurse) | 7 | Wheelchair post in 3 commands; dark mode readable |
| U21 Imran (rider) | 6 | Rider rest-stop post; slow 3G timeouts |
| U13 Ananya (journalist) | 7 | 3 story leads; Timeline under-reported stars (fixed) |
| U18 Lakshmi (72) | 6 | Faced 2 problems; jargon hard (Validated, Survivor, fix #1) |
| U19 Vikram (blind) | 6 | Accessibility post; country dropdown unreachable by name (fixed) |
| U28 Diya (16) | 6 | School toilet post (double-posted); wants profile privacy |
| U24 Karthik (organiser) | 7 | New Clan "Chennai Ward Voice", Room on night buses, petition fix; wants an "Almost Validated" list |

## Built and fixed today

- **Problem Timeline** (owner idea #9) on every problem page, with star milestones after Ananya's review. Unit tests.
- **Late joiners are invited to try existing fixes** (F14). Unit test.
- **Tamil/Hindi on the problem page**: ~45 strings, solution cards, star, Survivor, Solved-when, Try it, Timeline.
- **Language picker on the welcome step** (F22).
- **Location dropdowns get unique names** ("Which country?", "Which city or area?") — screen readers and phones could not reach them.
- Test environment: dev-server crash (React dev-only async tracking overflow) → auto-restart; agent tool fixes (waits for interactive page, clicks radio/checkbox cards by label, only keeps the app's cookies, shows the current language).

## Regression

Unit tests 167/167 · typecheck clean · lint clean · e2e 40/40 (4 failed under load in the full run, all passed when re-run alone) · production build OK · released to http://localhost:3200 (release 0.1.4).

## Open (next)

B44 landing headlines untranslated · B46 Room chat box (tool check) · Diya's double post (confirmation after Post) · F18 Treasure Hunt deadline + link to problem · F19 "Acknowledged by authority" + F3 evidence/export for officials · F21 anonymous posting / profile privacy for minors · plain-word mode for elderly users · live-region announcements after fix/star (Vikram).
