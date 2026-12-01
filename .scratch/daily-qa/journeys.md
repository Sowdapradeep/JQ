# Journeys every app must survive — shared coverage board

Every agent, every session: pick **at least 3 journeys from the top of the "least recently covered" list**, do them for real, and **verify the result** (see the check column). Then add a line to the log at the bottom. Next agents pick what was covered least recently, so nothing goes untested for days again.

Why this exists: on Day 6 the owner found that **Sign out did nothing** — after 20 hours and 15 agents, nobody had tried it, because every agent only signed in and nobody checked their account actions.

| # | Journey | How to verify it really worked |
|---|---|---|
| J1 | Sign out from the account menu (`do "click::Account menu for <you>" "click::Sign out"`) | `goto /notifications` must now ask you to sign in. Then `signin` again. |
| J2 | Sign out from your profile page | Same check as J1 |
| J3 | Open /sign-in while already signed in | You are taken on to the app, not shown the sign-in card |
| J4 | Edit your profile (name / skills / interests) | `goto /profile` shows the new values |
| J5 | Change a setting (notification switch, theme, language) | Reload: still changed |
| J6 | Post a problem, then edit it, then delete it | The page shows the edit; after delete the link is gone (404) |
| J7 | "I face this too" then undo it | The count goes up by 1, then back |
| J8 | Propose a fix, then delete it | Shows, then disappears |
| J9 | Star a fix, then unstar it | Counts move both ways |
| J10 | Comment, edit the comment, delete it | Each step visible |
| J11 | Mark one notification read, then all read | Bell count goes down to 0 |
| J12 | Create a Clan, ask to join another, leave a Clan | Membership pages reflect it |
| J13 | Open a Room, add a task, move it to Done, send a chat message | Each visible after reload |
| J14 | Report something (choose a reason) | You get a confirmation |
| J15 | Search with Ctrl K / "Jump to…" | Results lead to the right page |
| J16 | Share / copy link on a problem | A link is given |
| J17 | Use the app on --phone --slow3g for 5 actions | Note anything that times out |
| J18 | Switch language, move to 3 pages | Language stays everywhere |
| J19 | Treasure Hunt: post a job / apply / submit work | Each status visible to the other side |
| J20 | Browser back/forward after a form submit | No duplicate posts, no lost text |

## Rules for every agent (self-improvement)

1. **Verify every action.** After a click that should change something, look again (or `goto` the page) and confirm it changed. "No error" is not proof.
2. **Try the boring buttons.** Sign out, settings, delete, undo, back. Those are where bugs hide.
3. **End your report with "How we should test better"**: what you could not test, what the tool lacked, what the next agent should try. The PA folds these into the brief before the next wave.

## Coverage log (newest first) — append: `time · agent · J# · OK/BUG · one line`

- 30 Nov ~11:40 · X8 Vivek · J1 · OK · Account menu > Sign out worked; /notifications then asks to sign in. No "You're signed out" message. Signed in again OK.
- 30 Nov ~11:35 · X8 Vivek · J8 · BUG (P1) · Wren proposed fix #2 twice: after Propose the list still showed "1 solution" both times, so a duplicate fix was posted (reload showed 3). Poster Vivek got no notification for any of the 3 fixes on his own problem. Only "Delete solution" (no edit); all three delete buttons have the same name.
- 30 Nov ~11:30 · X8 Vivek · J7 · BUG (P2) · Face/undo count moves 2->1->2->1 correctly, but undo silently deletes my written experience, my star still counts as "people who face it" after undo, and each re-face sends a duplicate "There are 2 fixes" notification.
- 30 Nov ~11:25 · X8 Vivek · J9 · OK · Star/unstar moved "Solved when" 0->1->0->1 (desktop and phone). But the poster's own star counts as "others", not "people who face it".
- 30 Nov ~11:20 · X8 Vivek · J13 · OK · Created a Clan, opened a Room from the problem, sent chat, added task, moved To Do->Doing->Done, deleted a task (native confirm). Room tab title is the generic site title.
- 30 Nov ~11:15 · X8 Vivek · J10 · OK · Wren commented, edited ("edited" label shown). Vivek notified of the comment.
- 30 Nov ~11:10 · X8 Vivek · J6 · OK · Posted, fixed a title typo via Edit (no "Saved" message), deleted a second problem (confirm dialog, lands on home with no "Deleted" message, old link 404s).
- 30 Nov ~11:30 · X6 Revathi · J18 · BUG (P2) · Tamil and Hindi stay on across all pages (lang=ta/hi), but only the nav, feed filters, card meta, problem page body and post form are translated. Every page H1, home, Clans, Treasure Hunt, Pulse, Notifications, Profile, Settings, welcome page and all header aria-labels stay English. In Tamil the desktop header overflows: theme toggle and "Post a problem" are cut off at 1366px.
- 30 Nov ~11:25 · X6 Revathi · J17 · OK · Phone with slow 3G: 10 pages opened (13 to 34 s each including browser start, no blank pages). "I face this too" with a story, then Undo, both worked (1 -> 2 -> 1). The problem page once took longer than the tool's 20 s limit.
- 30 Nov ~11:20 · X6 Revathi · J15 · OK · Ctrl+K, type "Pension", Enter opens /search?q=Pension using only the keyboard.
- 30 Nov ~11:15 · X6 Revathi · J6 · OK (edit only) · Posted a problem with a Tamil title using the keyboard for selects, radios and submit. Edit problem saved the new city, frequency and impact (no "saved" message). Not deleted, because it is real content.
- 30 Nov ~10:30 · X6 Revathi · J13 · OK · Created Clan, opened Room for a problem, sent Tamil chat message, added task and moved it To Do -> Doing -> Done; all visible after reload. Room pages have generic tab title.
- 30 Nov ~10:20 · X6 Revathi · J3 · OK · /sign-in while signed in redirects to /profile.
- 30 Nov ~10:40 · U15 Sister Mary · J1/J2 · OK (with notes) · Account menu on phone and desktop shows NO "Sign out" item; only /profile has the button. Click there returned to / ; signed-out /notifications redirected away (tool crashes on that redirect, "Execution context destroyed"). Signed in again OK.
- 30 Nov ~10:35 · U15 Sister Mary · J11 · BUG (P3) · "Mark all read" works (8 -> All caught up, bell count gone). But opening a notification does not mark it read (still 8 unread) and there is no per-item "mark read".
- 30 Nov ~10:30 · U15 Sister Mary · J5 · BUG (P3) · Language ta persisted across reload and pages (PAGE line), but /settings and /trending headings stayed English. Switched back to English OK.
- 30 Nov ~10:20 · U15 Sister Mary · J8 · OK · Deleted a solution I had posted on the wrong problem (2 -> 1 solutions).
- 30 Nov ~10:30 · U31 Farhan · J1 · OK · Account menu > Sign out; /notifications then redirected to /sign-in?next=%2Fnotifications; signed in again fine.
- 30 Nov ~10:25 · U31 Farhan · J10 · OK · Posted comment, edited it (shows "edited"), deleted a second one via "Delete comment: <text>" (count 2 to 1). Plain "Delete" is ambiguous with "Delete solution".
- 30 Nov ~10:20 · U31 Farhan · J9 · OK · Star on a fix 0 to 1 (button became "Starred"), clicked again, back to 0.
- 30 Nov ~10:15 · U31 Farhan · J16 · PARTIAL · "Copy link" click gave no visible confirmation in text dump; WhatsApp share link present. Cannot verify clipboard.
- 30 Nov 11:12 · U21 Imran · J1 · OK · Account menu > Sign out: account menu gone from home, signin again worked. Tool crashes on goto /notifications while signed out (redirect).
- 30 Nov 11:08 · U21 Imran · J7 · OK · Undo "I face this too" moved 3 to 2, redo back to 3 (verified by reload).
- 30 Nov 11:06 · U21 Imran · J11 · OK · Mark all read cleared the "6 unread" heading.
- 30 Nov 11:04 · U21 Imran · J9 · BUG · Star on a fix: clicked twice, count stayed 0/3 after reload, button still Star.
- 30 Nov 11:10 · U21 Imran · J17 · BUG · phone+slow3g: many actions crashed the tool ("Execution context destroyed") and one propose-fix took >2 min and stalled; fix did save. App was unreachable ~5 min mid-session.

- 30 Nov ~10:00 · U9 Kavya · J1 · OK · Account menu > Sign out; /notifications then redirected to /sign-in?next=%2Fnotifications; signed in again fine.
- 30 Nov ~10:00 · U9 Kavya · J13 · PARTIAL BUG · Chat message saved and visible. Task: first Add task (during a server restart) vanished silently; second showed in To Do after reload. Clicking the move-forward arrow did not move it (still To Do after reload; tool timed out, may be tool not app).
- 30 Nov ~10:00 · U9 Kavya · J12 · NOT VERIFIED · Request to join Mazdoor Saathi: server went down (connection refused) before I could see the result. Also tool targeted port 3400 not 3000.
- 30 Nov ~10:30 · U14 Ramesh · J7 · OK · Undo "I face this too" on Pension problem: count 5 to 4 after reload; faced again: 5.
- 30 Nov ~10:25 · U14 Ramesh · J1 · OK (caveat) · On --phone the do-click on Sign out failed ("nothing visible") until I added wait::1500; then /profile redirected to /sign-in.
- 30 Nov ~10:20 · U14 Ramesh · J11 · OK · Mark all read gave "All caught up" and no bell count (first click timed out in a server restart).
- 30 Nov ~10:15 · U14 Ramesh · J3 · OK · /sign-in while signed in went to /profile.
- 30 Nov ~10:40 · U30 Rahul · J20 · OK · Comment then browser back + reload: shown once, no duplicate. (QA tool reopens the LAST page for do, so do right after another goto can hit the wrong problem.)
- 30 Nov ~10:35 · U30 Rahul · J8 · OK · Proposed a fix on own problem (1 solution), deleted it: 0 solutions after reload.
- 30 Nov ~10:30 · U30 Rahul · J6 · OK · Posted, edited (edit visible), deleted a problem: link now Problem not found.
- 30 Nov ~10:25 · U30 Rahul · J1 · OK · Sign out from account menu; /notifications redirected to /sign-in?next=%2Fnotifications.
- 30 Nov 09:55 · PA (owner report) · J1 · BUG (fixed) · Menu "Sign out" sent no request: the menu closed before the form submitted. Fixed, test added.
- 30 Nov 09:58 · PA (owner report) · J3 · BUG (fixed) · Signed-in people were shown the sign-in card. Now redirected.
