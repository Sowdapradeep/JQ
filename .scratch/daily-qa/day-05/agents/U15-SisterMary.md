# U15 Sister Mary — Day 5
Score: 7 — Posting was fast and dark mode is very readable on a phone, but the radio click failed once, search does nothing, and nobody-else's healthcare problems were thin.

## What I did (in order)
1. signin (first attempt crashed: page.evaluate "Cannot read properties of null (querySelectorAll)"; second attempt worked)
2. goto /problems/new
3. `do` fill+submit: FAILED (click "In one city or area" timed out at 20s). Form was left empty.
4. screenshot (accidentally in parallel; useless)
5. `do` again without the scope radio: posted OK -> "No wheelchair or stretcher at casualty entrance at night"
6. goto /?q=hospital (search param ignored, shows normal home)
7. click "Hospital queues start at 5am" (13 faced, Validated)
8. `do` fill experience + "I face this too" -> "You face this too." (count went 13 -> 15, not 14)
9. goto /notifications: 4 unread, one is "2 fixes for Hospital queues" (good, relevant)
10. goto the problem page again, looked at fixes (Star shown; I did not star because I have not tried either fix)
11. 3 screenshots in dark phone mode (U15-mine, U15-problem, U15-notif) and viewed them.

Posting time: 3 commands from the form open (goto, failed do, successful do); 2 if the radio had worked. Including signin: 4-5.

## Problems I posted
- "No wheelchair or stretcher at casualty entrance at night" -> /problems/a919032c-2550-4607-95d9-6549dea5d3e1
(No patient names or details; kept to facilities.)

## Bugs
- P2: Clicking the "In one city or area" radio by name times out (20s) in `do` on /problems/new at phone size. Expected it to select. Might be hidden/covered by styled label. Scope stayed "Everywhere", which is wrong for a single hospital.
- P2: After failed `do`, the whole page state is lost (expected by tool design, but costly).
- P3: "I face this too" went 13 -> 15 (page showed 15 people / 6 experiences). Possibly another persona at the same time; unverified.
- P3: Signin crash on first try (null querySelectorAll in browse.mjs line 212), worked on retry.
- P3: Console error: React hydration mismatch on /problems/new.
- P3: Home search `?q=hospital` is ignored; no way to find healthcare problems except scrolling or tags.
- P3: Next.js dev badge ("N") overlaps the bottom-left of the screens (dev-only).

## Hard to use / confusing
- Dark mode readability in low light is good: large white headings, strong contrast, orange primary buttons. Weak spots: grey metadata (author, "4m ago", "Everywhere", "Every day") is dim, and the monospace tag chips and "ON THE WAY TO VALIDATED" labels are small and low contrast. Progress bars for 0/10 are almost invisible grey on dark.
- Notifications screen: easy to read, large text, orange unread dots clear. Tinted cards are brownish; fine.
- Mobile layouts have huge hero blocks; the "I face this too" button needs a scroll on my own-problem page but is above the fold on others (good).
- Form is long on phone. Scope radios are not obvious.
- Problem page for another person's problem in "Karachi, Pakistan" shows I could say "I face this too" even though I am in Tirunelveli. Location ignored, fine, but confusing.
- Star requires trying a fix; no "I will try later" option.

## Speed
- Post submit and pages felt fine. The failed click cost 20s of waiting.

## Feature ideas
1. Tag/keyword search (e.g. #health, #hospital) and a Healthcare category filter.
2. A privacy reminder/check on post form that warns if text looks like a patient name or number (important for nurses).
3. Quick "post in 3 fields" mode for night shift on phone; save draft.
Would vote for: tag search; a "night mode by default" setting.
