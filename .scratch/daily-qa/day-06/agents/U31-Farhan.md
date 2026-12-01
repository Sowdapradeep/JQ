# U31 Farhan — Day 6
Score: 7 — Built-fix, comment, star, edit and sign-out flows all worked, but the app restarted several times and demo data vanished, leaving only 3 software problems to build for.

## What I did (in order)
1. Signed in, browsed home and the #software tag while waiting. Notifications showed Khata got 3 stars (Imran, Murugan, Selvi).
2. Checked Khata problem "No simple app to keep my shop's credit book d3q4t": 4 people face it, my fix has 3 stars, "Solved when 3/3 people who face it, 0/15 others", 0 comments.
3. Proposed built fixes on 3 software problems and commented to invite people on each (table below); verified each fix and comment appears.
4. Journeys J16, J9, J10, J1 (logged in journeys.md).
Links are role-play GitHub release URLs (https only is accepted by the tool); the apps are fictional.

| Problem | What I built | Link |
|---|---|---|
| GST billing app crashes when bill has more than 20 items (/problems/ce5ec415-a27b-439a-9816-7445483acbd0) | QuickBill Lite: offline GST bill maker, web app + 4 MB APK, 30 rows at a time, autosave per item, auto invoice no., CGST/SGST, PDF share | https://github.com/farhan-d3q4t/quickbill-lite/releases/tag/v0.3 |
| Delivery app marks me late when GPS drifts in basement parking (/problems/c47e05c9-9838-4482-8896-f5d16583e51f) | RideProof: one-tap offline "Arrived" proof (time, last GPS, photo, order ID) and a WhatsApp/PDF proof for support | https://github.com/farhan-d3q4t/rideproof/releases/tag/v0.2 |
| Staff attendance app needs GPS but no signal inside hospital (/problems/8992091b-1671-4522-b27a-f5dda325932e) | PunchLater: offline punch-in time record, ready message and monthly sheet for in-charge | https://github.com/farhan-d3q4t/punchlater/releases/tag/v0.1 |
| No simple app to keep my shop's credit book (Khata, Day 4, /problems/d72a9c7a-bdf6-443d-8ffd-fb707985e24a) | Khata (existing): 3 stars, 0 comments, not yet marked solved by "others" | example.org link on fix |

## Problems I posted
None (builder day).

## Bugs
- P3: Plain "Delete" is ambiguous on a problem page (Delete solution vs Delete comment). Labels "Delete comment: <text>" exist and work.
- P2 (infra): app refused connections several times; one `goto` crashed with "Execution context was destroyed" when commands ran back to back. Two parallel commands lock the browser profile (tool, not app).
- P3: "Copy link" shows no visible confirmation in the page text.
- P3: A person who does not face the problem can star a fix (I starred then unstarred Kavya's fix as a test).

## Hard to use / confusing
- Fix link shows only a domain ("example.org"), unclear what it is.
- No way to tell people who face a problem that a fix needs testing, except a comment; no @mention.

## Speed
Commands took 5-15 s each; one went over 180 s during a restart.

## Feature ideas (max 3)
1. Builder marks a fix "Please test" and everyone who faces the problem is notified.
2. "Tested by N people" with phone model, separate from stars.
3. Label on fix links: APK, web, script.
I would vote for offline-first / low-RAM badges on fixes.

## How we should test better
- Do journeys early in the session, in a clean state.
- The tool should print what changed after each action and capture toasts/clipboard for Copy link.
- Unique labels or click-nth for repeated buttons (Delete, Star).
- No parallel commands per persona; add retry on restart.
- Not covered by me: J2-J8, J11-J15, J17-J20; next agent should take J11, J13, J19.
