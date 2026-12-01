# U21 Imran — Day 5
Score: 6 — Core flow works, but slow3g phone sessions hit goto timeouts and the signin command crashed.
## What I did
1. signin crashed twice (TypeError querySelectorAll of null); session was apparently already signed in.
2. S1: /notifications (16 unread: Potholes problem validated, hand pump job accepted) -> Mark all read -> / (goto timed out 20s but page rendered) -> /trending -> opened "Gig workers lose pay when the app goes down" -> pressed "I face this too" with short story (13 -> 15 people).
3. sleep 60
4. S2: /problems/new, posted problem in one go with `do`.
5. sleep 60
6. S3: /treasure-hunt (2 jobs), read "Water-timing SMS alert for 3 Madurai wards" (Rs 35,000) - did NOT apply: Madurai, 300 households, Tamil guide, not suited to a Chennai rider. Checked /notifications: 1 new (a fix for the Gig workers problem). Did not get to star it.
## Problems I posted
- "No rest or toilet stop for riders d3q4t" -> /problems/3bbbec31-a384-4c5e-955a-05a45d9de753
## Bugs
- `signin` crashes with "Cannot read properties of null (reading 'querySelectorAll')" (page.evaluate in browse.mjs:212), repeatable 2/2. Tool bug, P2.
- `goto /` timed out at 20s on slow3g twice though content came through. P2 on phone.
- "I face this too" on "Gig workers..." showed count jump 13 -> 15 (expected 14). Possibly a concurrent user; unverified. P3.
- The Gig workers problem is shown as posted by "Imran Khan" and I could still press "I face this too" on it; unclear if own-problem. P3.
## Hard to use / confusing
- Problem page is very long; the face-this-too box and solutions are far down, much scrolling one-handed.
- Home page is heavy (3D/universe, repeated text blocks), bad for a rider with 1 minute.
- Treasure Hunt has no location/skill filter; only 2 jobs, none in Chennai. Completed jobs mixed into the list.
- Post form has many fields; long for a rider typing between orders.
## Speed
- / slowest (timeout). /problems/<id> and /treasure-hunt okay. Post submit fine.
## Feature ideas
1. Short "quick post" form (title + one tap category) for riders.
2. City filter on Treasure Hunt and "jobs near me".
3. Lightweight home on slow networks. I would vote for: a map of rest/water points for riders.
