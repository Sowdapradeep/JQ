# U15 Sister Mary — Day 5
Score: 6 — Posting and supporting worked, but the app dropped connections three times, the Account menu has no Sign out, and nothing I could actually test yet deserved a star.

## What I did (in order)
1. Signed in (phone, dark). Home looked fine.
2. Posted "HMIS patient-record software freezes at shift change when everyone logs in" (no patient details).
3. Posted "Staff attendance app needs GPS but there is no signal inside the hospital building". Imran d3q4t later said he faces it too (notification).
4. Opened "College ERP portal crashes during exam registration" and clicked "I face this too" with a UPI story I meant for another page. The tool had kept me on the ERP page, so my story was attached to the wrong problem. My mistake, but see Bugs/tool notes.
5. "I face this too" on "UPI QR payment shows success on customer phone but money comes hours later" (I do pay by UPI on night shift).
6. Opened "Pension status website only works on a computer d3q4t" (already supported earlier). Read Rahul's fix (Desktop site, zoom). I am not a pensioner and did not try it, so no star.
7. "I face this too" on "Eye hospital appointment website has tiny letters and no Tamil" (relatives at OP counter ask me). Proposed a fix: Chrome text scaling and Translate to Tamil.
8. Proposed a UPI fix on the Eye page by mistake (the tool reopened the previous page). Deleted it (solutions 2 -> 1). Posted the proper UPI fix on the UPI problem, with the NPCI dispute link. It saved even though the tool crashed.
9. Journeys J5, J11, J1/J2 (see board, logged in journeys.md).
10. No stars: I did not try any fix that worked for me.

## Problems I posted
- HMIS patient-record software freezes at shift change when everyone logs in — /problems/5aac693e-0247-4fe3-b3c2-e55a125bfd31
- Staff attendance app needs GPS but there is no signal inside the hospital building — /problems/8992091b-1671-4522-b27a-f5dda325932e

## Bugs
- P2 App connection refused / restarts: ERR_CONNECTION_REFUSED at least 3 times in about 40 minutes (also one "Target crashed"). Steps: any `do` or `goto` mid-session. Expected: stable. The form submit still saved in one case, so the user can not tell if a post went through.
- P2 Tool/app: after a failed or crashed command, the next command reopens the LAST page, so a form can be filled on the wrong problem (this happened twice: ERP and Eye hospital). Real users could do the same if the page changes under them. Suggest showing the problem title next to "Propose a solution".
- P3 Account menu (phone and desktop): clicking "Account menu for Sister Mary d3q4t" shows no "Sign out" item to the tool. Sign out is only on /profile. Expected: in the menu (the brief says J1 uses the menu).
- P3 Opening a notification does not mark it read (8 unread stayed 8); no per-item mark read. Mark all read works.
- P3 Language: Tamil persists, but /settings and /trending headings stayed English while PAGE said [language: ta].
- P3 Signed-out `goto /notifications` makes the tool crash ("Execution context was destroyed"); likely the redirect to sign-in, hard to verify.
- P3 Settings > Appearance shows Light/Dark buttons but there is no visible selected state in the text dump.

## Hard to use / confusing
- After "Propose solution", no clear confirmation message; I had to reload and count solutions.
- Tag pages are the only way to find software problems; /trending shows old demo items first.
- Nurse view: no way to filter by "hospital software".

## Speed
- Several pages took 20+ seconds after restarts; one `do` ran over 120 s.

## Feature ideas (max 3)
1. Show the problem title right above the Propose-a-solution and experience forms (prevents wrong-page posts).
2. Confirmation toast and "Undo" after posting a fix.
3. Offline / low-network draft saving so a post is not lost when the server drops.
Would vote for: a "software" filter on the home feed.

## How we should test better
- The tool should print the current URL and problem title before and after every `do`, and refuse to act if the page was reset after a crash.
- Add a `menu` command that lists the items inside the account menu, and a `look` that keeps the current page (it resets to /).
- Handle redirects (sign-in) without crashing, so signed-out checks can be automated.
- Report the app's restarts to the agent as "retry" automatically.
- Next agent: test J6 (edit then delete a problem), J12 (Clan join/leave) and J20 (back after submit), which nobody has logged today. I could not test starring a fix because I had no problem where I had really tried one.
