# U13 Ananya — Day 5
Score: 7 — Counts on card, meter and Timeline mostly agree and Timeline is a useful story tool, but identical timestamps, a phantom "You face this too", and a dev-error startup make me cautious.

## What I did (in order)
1. signin, then /trending. The app first returned a build error page (solutions.tsx "use client" directive misplaced, plus a _clientMiddlewareManifest.js MIME error). Retried a few times over ~1 min and it recovered.
2. Scanned /trending (24 cards) and /validated (15 validated, "10 people face this" min up to 15).
3. Scanned /pulse: People 76, Problems 110, "I face this too" 333, Fixes 22, Clans 5, Paid jobs 1. Funnel Posted 110 / Validated 15 / Being solved 2 / Solved 0. Validated 15 matches the /validated list.
4. Opened lead 1 "Hospital queues start at 5am" (/problems/f7a89a0e-c6c4-47a3-8410-7bb4888adb5b).
5. Opened lead 2 "Corporation water only at 4am d3q4t" (/problems/4a66ac61-0265-4904-9414-c4a02c05c595).
6. Opened lead 3 "Gig workers lose pay when the app goes down" (/problems/6b90c60d-649e-4ee9-8af7-f153f2f94276).
7. Commented on lead 2 asking the author (Selvi) for ward, start date and complaint number. Comment posted (comments went 1 to 2).
8. Did NOT press "I face this too" anywhere: I do not live with these problems. (Water page already showed "You face this too" — see bugs.)

## My 3 story leads
1. Corporation water only at 4am (Chennai, posted 2h ago): 14 people, 5 written stories, a working SMS-alert fix (4 stars, "120 households"), a Madurai NGO voice, quotes with figures (Rs 40 cans, 20 minutes of water). Local, fast-moving, quotable. Needs verification of the 120 households claim.
2. Hospital queues start at 5am (card says Karachi, Pakistan, 1d ago): 15 people, 6 stories, two fixes, one with 11 stars, a night-duty relative describing no chairs/water. Strongest momentum and a validated fix, but location is Karachi, and one story is about Coimbatore GH, so geography is unclear for a Chennai desk.
3. Gig workers lose pay when the app goes down (location "Everywhere", 1d ago): 15 people, 6 stories, one fix. Good national angle, but no city, so I cannot localise it.

## Count cross-check (card vs problem page vs Timeline)
- Hospital: card 15, page 15 / 10 needed, stories 6 / 3 and 6 stories listed. Consistent. Timeline "Validated: 10 people face it, 4 shared their story" is a snapshot, so fine.
- Water: card 14, page 14 / 10, stories 5 / 3 and 5 listed. Consistent.
- Gig: card 15, page 15 / 10, stories 6 / 3. Consistent.
- Pulse: Validated 15 = /validated count. OK.
- Mismatch/doubt A (Hospital, fix #2 by Kavya): shows "SURVIVOR" badge but "Solved when: 0/3 people who face it, 0/15 others" and 0 stars. A survivor with zero confirmations is confusing. Pulse also said "Kavya starred a fix" and "Ravi Kumar says the fix worked", and neither appears as a Timeline event; Timeline lists only one "said fix #1 worked" (Ananya Iyer) yet Rohan's fix shows "3/3 people who face it · 1/15 others" and 11 stars. So Timeline stars/worked entries (3 or 4 stated) do not add up with the fix box (3/3 plus 1/15 = 4 vs 1 Timeline entry; 11 stars vs 0 Timeline star events).
- Mismatch B (Water): Priya's fix shows "Solved when: ✓ 3/3 · 1/15 others", 4 stars, but Timeline shows one "said fix #1 worked" event. Same pattern.
- Timeline lacks any "stars" rows at all, though the brief says posted → faced → validated → fixes → stars.

## Bugs
- P1 Startup: /trending and / first returned empty pages with Next.js errors (solutions.tsx "use client" must be first; useState etc. in a Server Component; _clientMiddlewareManifest.js MIME 'application/json'). Self-recovered in about a minute. Looked like a hot-reload during editing.
- P2 Water page showed "You face this too. / Save experience / Undo" for Ananya although I never pressed it (possibly shared by the same persona name earlier or a stale state). Skeptic reading: the app may auto-mark.
- P2 Timeline stamps: for seeded problems posted, first face, first story, validated, fix #1 and "worked" all share one minute (28 Nov 8:26 pm). Reads as bulk-created; momentum cannot be judged from it, and a reader could say it was faked.
- P2 Timeline does not include star/"worked" events matching fix counts (see mismatches).
- P3 Hospital problem with "Karachi, Pakistan" but story text mentions Tamil-speaking doctors and Coimbatore GH: location data inconsistent.
- P3 Heading counts "15 people face this" appears as H2 and again as text near the form; "Timeline", "Survivors" appear twice in the heading list on the Gig page (duplicate headings, perhaps mobile/desktop copies).

## Hard to use / confusing
- No visible "last activity" or "new in 24h" number on the cards, so "trending" momentum is not shown, only totals.
- "Everywhere" as a location is useless to a journalist; want city/state.
- Names are all "d3q4t" test accounts, so I cannot tell real from fake; a "verified person" marker would help.
- "Solved when: ✓ 3/3 people who face it · 1/15 others" needs explaining.

## Speed
Trending, Pulse, problem pages all felt fine after the initial startup error.

## Feature ideas
1. Export/share a problem "fact card" with counts and a dated Timeline (screenshot-ready, with "as of" date).
2. Per-day counts in Timeline (faced +3 today) so momentum is visible.
3. Contact-the-author as a "press" request that does not need a public comment.
Would vote for: city filter on Pulse, and showing who confirmed a fix worked.
