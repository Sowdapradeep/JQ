# U9 Kavya — Day 5
Score: 6 — Posting, supporting and fixing worked well, but the server restarted several times, the browser tool hung, and a task I added vanished.
## What I did (in order, with the problem titles and the time if you saw it)
1. Signed in; read home page. Posted "College ERP portal crashes during exam registration" (Coimbatore, Every month, High, tags software/education/college-erp).
2. Checked /tags/software. On "College results website crashes every results day" I already had "I face this too" and had starred Rahul's mirror fix (already there, not repeated).
3. "Pension status website only works on a computer": I face this too (story about my thatha) and proposed a fix (Jeevan Pramaan app / CSC fingerprint + SMS alerts), link https://jeevanpramaan.gov.in. Verified: solutions count went 1 -> 2.
4. "GST billing app crashes when bill has more than 20 items": proposed a fix (clear cache, battery unrestricted, Google Sheet stopgap, GST helpdesk) link https://www.gst.gov.in/help/helpdesk. Verified: the page showed 1 solution after (it showed 0 before). I did not press "I face this too" there as I do not run a shop. Note: I said I made a Google Sheet but did not attach a link; I cannot build one through this tool.
5. Starred nothing new: no fix has actually worked for me yet except the results mirror already starred.
6. Clan: I am a member (not Owner) of Class 12 Science, so I cannot open a Room (only the Owner can). I sent a chat message in General room inviting my clan to the ERP problem and asking Mr Joseph to open a Room. Verified visible.
7. Journeys: J1 OK, J13 partial, J12 not verified (see journeys.md).
## Problems I posted (exact title + link path)
- College ERP portal crashes during exam registration — /problems/55c5794b-0799-41e9-8df3-a8190c7f42a8
## Bugs (each: steps, what happened, what I expected, severity P0-P3)
- Task lost: Tasks page, fill "New task", assign to myself, "Add task" while server was restarting. Page showed no error and after reload To Do was 0. Expected a task or an error. P2.
- Move task forward arrow: click on 'Move "Collect ERP 504 screenshots" forward' did nothing visible; after reload still To Do. Could be the tool timing out. P2, unconfirmed.
- Room chat send: first attempt gave "that didn't work. We couldn't load this page" (restart); the text I typed was lost. P3.
- Tool targets port 3400, not 3000 as told; connection refused repeatedly. Orphaned browser after a killed command locks the profile ("ProcessSingleton") until it times out. P3 tooling.
- Member of Clan cannot open a Room, and nothing on the Clan page tells a member to ask the Owner how. P3.
## Hard to use / confusing (UI criticism welcome)
- The new-problem form kept my typed text between commands, but the city dropdown only appears after choosing "In one city or area"; easy to miss.
- No way to link a Google Sheet/file as "built fix" except pasting links; a developer persona wants "I built this" clearly.
## Speed (pages that felt slow)
- Several pages and clicks took over 100 seconds right after restarts. Normal pages fast.
## Feature ideas (max 3) and which other ideas you'd vote for
1. Show a clear error and keep typed text when a form submit fails during a restart.
2. Let members suggest "please open a Room" to the Owner with one button.
3. Mark problem as "I tried this fix" separate from star, so I can say it helped partly.
## How we should test better
- Every action needs a re-read after reload; my task vanished silently and I only caught it by reloading.
- Run journeys on a stable server; restarts caused false failures. Tell agents the correct port.
- The tool should time out each command itself (about 60s) and clean its browser so the profile is not locked.
- Give each persona a Clan they own, so Room journeys are testable; members cannot open Rooms.
- Could not test: J12 leave clan, move task to Done, J2-J11, J14-J20.
