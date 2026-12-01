# U21 Imran — Day 5
Score: 6 — Posting, "I face this too", fixes, notifications and sign out all work, but Star did nothing and the phone/slow3g session crashed or stalled often.

## What I did (in order)
1. Signed in (phone, slow3g). Opened "Gig workers lose pay when the app goes down" (I had already faced it; its only fix is a generic helpline tip, so I did not star it).
2. Posted two software problems (below).
3. Browsed /tags/software. Pressed "I face this too" on "UPI QR payment shows success on customer phone but money comes hours later" with my GPay/petrol bunk story. Worked.
4. Pressed "I face this too" on "Staff attendance app needs GPS but there is no signal inside the hospital building" with my basement GPS story. Worked.
5. Proposed a fix on the attendance GPS problem: Google Location Accuracy, Wi-Fi and Bluetooth scanning on, open Maps first, battery set to no restrictions, screenshot the Failed screen as proof, link to the Google support page. It shows as "1 solution" with a Delete button.
6. J7: Undo "I face this too" on the UPI problem (3 to 2), then redid it (back to 3). Verified by reload.
7. J1: Account menu > Sign out. The account menu vanished and I was signed out. Signed in again.
8. Notifications: 6 unread (fixes on my problems, Lakshmi/Rajan faced my pothole problem, etc). J11: "Mark all read" cleared the unread heading.
9. Tried to star Sister Mary's UPI fix (ask for the UTR, raise Help > Payment issue, then bank, then NPCI). That is the route that got my refund. Star failed, see bugs.

## Problems I posted
- "Delivery app marks me late when GPS drifts in basement parking" — /problems/c47e05c9-9838-4482-8896-f5d16583e51f
- "Rider app logs me out in middle of order after update, earnings screen hides tips" — /problems/4c1e991c-5a7f-4994-aa5f-9fcbbbe536b7
- Duplicate of the first one (same title) also exists: /problems/aeb462d8-fa77-4f7f-9792-fa8b731bf81e (see bugs).

## Bugs
- P1 Star does nothing. Steps: open the UPI problem, click "Star" on Sister Mary's fix, twice. Result: the page showed the stale message "You face this too.", the button stayed "Star" and "Solved when" stayed 0/3 after a reload. Expected the star to be recorded.
- P2 Duplicate post. My first `do` filled the whole form and made no click on "Post problem", yet a problem with the same title appeared (aeb462d8...). It may have been created by a Post-click-free path (Enter or autosubmit), or by a retried command. I could not tell which. Expected one post per submit.
- P2 Phone/slow3g crashes. Several commands failed with "Execution context was destroyed", "Target crashed" or a ProcessSingleton profile lock, mostly right after a form submit or redirect. The action did save in each case where I checked (the experience and the fix saved), but it looks like a failure to the user.
- P2 A propose-fix `do` ran over 2 minutes, then the app was unreachable (ERR_CONNECTION_REFUSED) for about 5 minutes. The fix had saved.
- P3 `goto /notifications` while signed out crashes the tool (redirect), rather than showing the sign-in page.
- P3 Stale messages: "You face this too." is shown after unrelated clicks (Star).

## Hard to use / confusing
- On a phone the fix card is long, and "Star" sits next to "Report", easy to mis-tap one-handed.
- The "Propose a solution" box carries no hint about the links format until you scroll.
- Notification "Farhan proposed a fix for Staff attendance..." arrived after I posted my own fix there. It is not clear which fix is meant.

## Speed
- Problem pages and form submits on slow3g: 5-30 s. The propose-fix submit was the slowest (over 2 min, possibly because the server was restarting).

## Feature ideas (max 3) and votes
1. Rider-app "GPS problem" flag, so a late mark from drift can be disputed with a screenshot (my own problem). A matching Connectify idea: a screenshot-proof template in fix posts.
2. Offline-safe submit: keep typed text and retry on slow networks, and show "sending" status.
3. Show the "tips" line separately, an app-side idea. For Connectify: confirm a star with a toast.
Votes: Sister Mary's UTR checklist for UPI, and a Tamil version of the pension/eye-hospital sites.

## How we should test better
- Journeys done: J1 OK, J7 OK, J11 OK, J9 BUG (Star), J17 BUG (crashes and slowness). Not done: J8 delete of my fix (kept it so others can see it).
- The tool crashes on redirects and form submits. It should wait for navigation, and it should say "action probably saved, run look". An agent cannot tell a crashed command from a failed action.
- The tool should print a result line after `do`, such as the final URL and MESSAGES, even with no flags, so no one has to re-look.
- Add a "count" command (people who face it, stars, unread) so verification is one line.
- Run two agents against the same profile name only one at a time. A background command left running locks the browser profile, so make a clear error for that.
- Add a test that a form with no click on Post never creates a problem, and a Star journey with a count check.
