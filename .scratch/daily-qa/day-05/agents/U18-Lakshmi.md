# U18 Lakshmi — Day 5
Score: 6 — Core flow works (face-this-too with story, timeline, fix found), but the app broke mid-session and jargon is hard for a 72-year-old.
## What I did (in order)
1. Signed in (--tablet). Home page read: headline, three big cards, ten trending problems, "How it works" (post it / prove it / team up / fix it).
2. Tried the FAQ button "When does a problem become Validated?" -> ACTION FAILED (nothing visible with that name); the app was then showing a build error page (see bugs).
3. Waited 45s, app recovered. Looked through /trending and /validated.
4. Opened my own problem "Pension status website only works on a computer d3q4t" (/problems/e0eb74e8-8e6d-462c-a3b4-0a19d03a4283, posted 1h ago). 3 people face it. Read the Timeline: "Lakshmi posted it 9:02 pm; Selvi first said I face this too 9:04 pm; Selvi shared first story 9:04 pm; Rahul proposed fix #1 10:12 pm". I understand it - it is a simple list of what happened and when, in order. I would only want it to say "Rahul suggested a solution" instead of "fix #1".
5. Pension fix check: YES. Rahul d3q4t (marked SURVIVOR) proposed: Chrome menu > Desktop site, Add to Home screen, zoom 150%, save login. Cost Rs 0, 5 minutes, worked for his mother. It has a Star button; I could not star it as the problem owner? (Star button showed, I did not press it - I have not tried it yet on my phone.) Panel says "Solved when: 0/3 people who face it" - confusing.
6. "I face this too" with story on "Night buses skip our stop after 9pm" (/problems/0ae6e746-c14e-4d0d-b6a9-fe50a307fee7): story about no shelter at the temple bus stop in Madurai. Count went 13 -> 14, "Undo" button appeared. Worked.
7. "I face this too" with story on "Potholes on the delivery route d3q4t" (/problems/9ba13c83-1622-4fe5-879c-5eac1b431f76): story about potholes near the temple, nearly fell. Count 10 -> 11, my story shows. Worked.
## Problems I posted (exact title + link path)
None today (posted the pension one earlier: /problems/e0eb74e8-8e6d-462c-a3b4-0a19d03a4283).
## Bugs
- P1: Dev build error across the whole app for a while: "./src/app/(shell)/(contained)/problems/[id]/solutions.tsx:2:1 The 'use client' directive must be placed before other expressions". Pages (/, /problems?q=, /people) came back with empty headings/text. Recovered after ~45s. Expected: never blank.
- P2: Real problem text mixes with test names ("d3q4t", "dr7md") - cosmetic, but confusing to an elderly user.
- P2: Search "/?q=pension" ignored the query and showed unrelated latest problems; no visible search box for tablet user.
- P3: On the potholes page "0 people face this" appears twice in related-problems area while real count is 10 - looks contradictory.
- P3: On the bus problem, the "Solved when: 3/3 people who face it · 0/15 others" line is unreadable to a layperson.
## Hard to use / confusing
- Words: Validated, Clan, Survivor, Room, Timeline, "Propose solution". Home FAQ buttons exist but the Survivor meaning is nowhere simple. "Survivor" for a person who gave a fix sounds scary.
- "Fix #1" and "Solved when" progress numbers confuse. Text on tablet is fairly small for me; no obvious text-size control.
- Potholes problem is titled "on the delivery route" - I nearly skipped it though it is my problem. Titles should be plain.
- The "I face this too" button is a link ("I face this too ↓") that scrolls down to a form, then a second button of same name - two steps.
## Speed
No page felt slow after recovery; the broken period lasted about a minute.
## Feature ideas (max 3)
1. Big-text / simple mode toggle and Tamil on every label by default for older users.
2. A "Say it by voice" box for the story, since typing is slow.
3. Search box that really searches ("pension", "bus stop") and shows local (Madurai) problems first.
Would vote for: phone-friendly pension fix guide; a bus shelter petition template (Priya's signature letter).
