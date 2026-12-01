# U14 Ramesh — Day 5
Score: 6 — Posting, supporting and notifications work well on my phone, but the server kept refusing connections, a stale tag list showed a deleted problem, and I could not honestly test fixes that live on other sites.

## What I did (in order, with the problem titles and the time if you saw it)
1. Signed in on --phone. Read the home page, then looked at the #software tag list.
2. Posted "GST billing app crashes when bill has more than 20 items" (tags software, billing).
3. Posted "UPI QR payment shows success on customer phone but money comes hours later" (tags software, banking).
4. Supported "Pension status website only works on a computer d3q4t" with my story (GST portal logs me out while filing, phone only).
5. Supported "GST filing is too confusing for tiny businesses" with my story (portal logout, late OTP). That problem has since gone, as the demo data was removed.
6. Looked at my old problem "No simple app to keep my shop's credit book d3q4t": fix by Farhan is Khata (link example.org). I clicked "Try it". It opens an outside link I cannot follow in this tool, so I could not check it. I did NOT star it.
7. Notifications: 12 unread (3 people faced my UPI problem within minutes; fixes on the Pension problem I now face).
8. Pension problem now had 2 fixes. Fix 1 (desktop site + zoom 150% + saved login) would help the tiny buttons, but a saved login does not stop the portal timing out. Fix 2 (Jeevan Pramaan, SMS alerts) is for pensioners, not me. Not starred, nothing worked for me.
9. My GST billing problem got 2 fixes: (a) Kavya, clear cache, battery Unrestricted, plus a Google Sheet bill; (b) Farhan, QuickBill Lite offline GST bill maker (web + APK). Both are real and useful ideas, but I could not install or run them from this tool, so I did not star either. I would try QuickBill Lite on my Redmi in the shop. Farhan also commented on the problem.
10. Journeys (owner's order): J3, J11, J1, J7 below.
11. Bell: Mark all read gave "All caught up".

## Journeys done
- J3 OK: /sign-in while signed in went to /profile.
- J11 OK: Mark all read, then "All caught up" and no bell count. First click timed out (server restart).
- J1 OK with a caveat: sign out via account menu then /profile redirects to sign-in. See bug 2.
- J7 OK: Undo "I face this too" on the Pension problem, count 5 to 4 after reload; faced again, back to 5.

## Problems I posted (exact title + link path)
- GST billing app crashes when bill has more than 20 items: /problems/ce5ec415-a27b-439a-9816-7445483acbd0
- UPI QR payment shows success on customer phone but money comes hours later: /problems/1aac6a6f-c1da-46e7-82a1-9cf490d0d09a

## Bugs (each: steps, what happened, what I expected, severity P0-P3)
1. P2: Stale tag list. /tags/software (and /tags/banking) still listed "Bank OTP SMS arrives after 2-3 minutes on dual SIM phone" after the data removal, but opening /problems/f8f00ccc-18f2-43de-8014-8d8d745e6e2e gave 404. Expected: deleted problems vanish from tag lists.
2. P2: On --phone, `do "click::Account menu for Ramesh d3q4t" "click::Sign out"` failed with "nothing visible called Sign out". With a `wait::1500` between the two it worked. Real users on slow phones may tap before the menu is ready; could be the menu being slow to render.
3. P2: Server refused connections 3 times in about 20 minutes (restarts), once making a command hang past 120 s.
4. P3: The "Try it" link on a fix gives no sign of whether I tried it; no "I tried this" step except Star. Also the demo fix links point to example.org.
5. P3: On --phone, the "Open navigation" overlay hides the Account menu button, so the two cannot be combined in one `do`.
6. P3: The "do" step syntax "click::Open navigation ..." failed when run through eval (shell quoting), not an app bug, only a tool tip.

## Hard to use / confusing (UI criticism welcome)
- The "Your experience" box is below the fold, easy to miss. I almost pressed "I face this too" with no story.
- No way to say "I tried this fix, it half-worked". Only Star or nothing.
- Fix text is long on a phone; hard to read between customers.

## Speed (pages that felt slow)
- Problem pages and /notifications were slow right after each server restart. Otherwise fast on --phone.

## Feature ideas (max 3) and which other ideas you'd vote for
1. "I tried it: worked / partly / did not work" on a fix, with a one-line note.
2. A "software problems" filter on the home page instead of finding the tag.
3. Reply-by-WhatsApp/SMS notification, since I rarely open the app between customers.
I would vote for QuickBill Lite style offline billing, and for the Khata credit-book app.

## How we should test better
- Journeys J1, J3, J7 and J11 are quick; each took 2 to 4 commands. The tool should have a `check` step (assert text present or absent) so we do not eyeball output.
- Every `do` that opens a menu needs an automatic wait; today it needs a manual `wait::1500`.
- Add a tool command `expect-signed-out`, and let `look` print the account menu items after opening it.
- Could not test: an actual fix on another site or APK. Add "fix sandbox" links to test with, and tell agents to say "could not try" instead of guessing.
- The server restarts often; the tool should auto-retry on connection refused instead of printing the browser error page (which looks like a normal page and wastes steps).
- Check tag and search lists against the detail pages after data cleanup (bug 1).
