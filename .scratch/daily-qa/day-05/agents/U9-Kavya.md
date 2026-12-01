# U9 Kavya — Day 5
Score: 2 — I could not finish any real work: the solution box would not accept typing on laptop, then the whole app went down (connection refused) for 15+ minutes.

## What I did (in order)
1. Signed in as "Kavya d3q4t" (laptop, no flags). Home page loaded fine.
2. /trending: read the list (Anganwadi meals, Corporation water, Job scams on WhatsApp, etc.).
3. Opened "Job scams on WhatsApp" (/problems/bab9634c-ad88-42be-8743-8094b9816eb4) to propose a fix (college "scam check" sheet, Rs 0).
4. Tried to type into "Propose a solution" 6+ times (fill and do) - failed every time on laptop.
5. Tried to click "Propose a solution" then fill in one `do` - the command hung over 120s and I had to stop it.
6. Orphaned browser kept my profile locked, then the app at localhost:3400 refused connections. Retried for ~20 minutes: still down.
7. Not done: Validated browsing, 2nd solution, starring fixes, Clans/Rooms check, posting a campus problem.

## Problems I posted
None (app down).

## Bugs
- P1: On /problems/<id> (laptop width, no flags) `fill "Propose a solution"` and `fill "Add a comment"` fail with "no field labelled ...", though `look` lists them as textareas. "Your experience (optional)" and "Links (optional...)" fill fine. Same label worked once with --phone. Expected: the textarea accepts typing. A real user may be unable to propose a fix or comment on desktop (could also be a tool/hydration timing issue, unsure).
- P1: `do "click::Propose solution" "fill::Propose a solution::hello"` hung >120s and left the browser profile locked ("ProcessSingleton" error) for later commands.
- P0: App at localhost:3400 returned ERR_CONNECTION_REFUSED from ~22:15 for 15+ min (also briefly earlier after a crashed scroll/fill command). Server seems to die under load or after a hung request.
- P3: `scroll down` then `fill` crashed with "Execution context was destroyed" (navigation) - page re-navigated by itself.

## Hard to use / confusing
- Job scams page shows a "Timeline" section appearing after a while (page changed between visits), fine but surprising.
- The only solution on the Job scams problem (a families WhatsApp group for updates) does not match the problem (fake job offers) - looks like seed/filler content.
- "Propose for" dropdown offers "Class 12 Science d3q4t" - not my Clan (I am in a college Clan), confusing.

## Speed
Home and /trending loaded OK. Problem page fine at first, then hang/crash when interacting.

## Feature ideas (max 3)
1. Show a "Scam check" template / pinned checklist on scam problems.
2. Let a solution carry "cost in rupees" as a field so students can filter cheap fixes.
3. Draft autosave for solution text, so a failed submit does not lose typing.
Would vote for: a college-Clan problem filter by campus.

## Second session (app restarted, fill bug fixed)
Score now: 7 - everything worked except Room chat typing.
- Fix 1 on "Job scams on WhatsApp" (/problems/bab9634c-ad88-42be-8743-8094b9816eb4): college Scam-check sheet, Rs 0. Posted OK as "proposed fix #2".
- Fix 2 on "Hospital queues start at 5am" (/problems/f7a89a0e-c6c4-47a3-8410-7bb4888adb5b): NSS volunteers give numbered time-slot slips, about Rs 40. Posted OK.
- Starred Rohan Gupta's helpline fix on the Hospital queues problem - worked, button became "Starred".
- /validated browsed (15 problems listed). Clans: I am a Member of "Class 12 Science d3q4t"; its Room "School lab has no microscopes" shows my earlier research messages, tasks and files tabs exist.
- Posted problem: "Hostel Wi-Fi drops every evening, we cannot attend online labs d3q4t" -> /problems/e3ef33aa-a993-437d-acd7-86e6c220507f (I did not set the location radio; stayed Everywhere).
New bugs:
- P2: Room chat: `do "fill::Message::..." "click::Send"` fails twice with "Element is not an <input>, <textarea>... " so I could not send a Room message with the tool. Label "Message" seems to match a non-input element.
- P3: /clans/class-12-science-d3q4t goto timed out at 20s (page still rendered) - slow.
- P3: Form on /problems/new does not survive between commands (expected per brief), `do` works only if I goto first.
