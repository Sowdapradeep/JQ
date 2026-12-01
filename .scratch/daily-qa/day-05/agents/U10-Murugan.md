# U10 Murugan — Day 5
Score: 4 — I could post and say "I face this too", but Tamil would not stay on, the app was down twice, and nobody has replied to me yet.
## What I did (in order)
1. Signed in. Home page slow on slow3g.
2. Clicked தமிழ் on the home page. Only the hero text changed to Tamil; the heading text on the page stayed mixed.
3. Went to /problems/new. The form was still English (no Tamil labels). Several tries failed (the tool said "no field labelled Title", then a click timeout, then the app went offline: ERR_CONNECTION_REFUSED twice, about 3 minutes lost).
4. Posted my problem (in Tamil) after the app came back.
5. /trending: clicked தமிழ் again, then looked at the page. Everything was English again.
6. Opened "Voltage drops damage fridges and fans" (Patna). Pressed "I face this too" and wrote a short Tamil story. The count went 13 to 14.
7. Opened "Farmers can't get fair price at the market". Pressed "I face this too" and wrote a short Tamil story about paddy procurement delay.
8. Tried "Star" on the voltage fix (one slow timeout, one click that did nothing visible). It still shows "Star", so it did not register. I had not tried the fix, so I stopped.
9. /notifications: 5 unread, all "there is a fix for a problem you face". Nothing about my post. No replies yet.
## Problems I posted
- "போர்வெல் மோட்டார் அடிக்கடி கரண்ட் கட்" -> /problems/a4792465-d757-42fb-9d18-e3ca1976ae9f
## Bugs
- Language choice does not stick (P1). Steps: click தமிழ், then goto any page or run another command. Result: back to English. Expected: Tamil stays on every page. Could be an artefact of the test tool reopening the page each command, but it is a real problem for a Tamil-only user.
- Form pages (/problems/new) have no Tamil labels at all, even right after pressing தமிழ் (P1). Expected: Tamil labels for Title, Description, How often, and so on.
- App server went offline twice (ERR_CONNECTION_REFUSED on localhost:3400), about 3 minutes in total (P1 if this happens in production; likely a dev-environment issue).
- The tool crashed ("Execution context was destroyed") after submitting a form while the page navigated. The submit itself worked, but I could not tell until I re-checked (P3, likely a tool problem). The first post attempt crashed this way and left no problem behind, so I had to repeat it.
- Star on a fix did not register or show any message (P2). Steps: open a Validated problem with 1 solution, click Star. Expected: the star turns on and shows a message.
- "In one city or area" radio could not be clicked by its label (P3, timeout), so I could not mark my post as local to Thanjavur. The post went in with the default "Everywhere".
## Hard to use / confusing
- Almost all the problems and fixes are in English. A Tamil farmer cannot read most of the feed, and there is no Tamil filter.
- The seed problems are mostly urban (apps, buses). Few farm problems; I found only one other farm one.
- The posted-success message is English: "When 10 people say I face this too and 3 of them share what happened, it becomes Validated". Too long for slow reading.
- Tag and impact fields are many for a person who types slowly. The Tamil keyboard needs a lot of taps.
- "Star" is not explained: does it mean I tried it and it worked? Unclear.
## Speed
- Every page took 10-20 seconds on slow3g; the home page was the heaviest (long FAQ and 3D-style hero). /problems/new and a problem page with the story form were slow. One goto timed out at 20 s.
- Form submit took a long time with no clear "saving" sign.
## Feature ideas (max 3)
1. Remember Tamil on every page (cookie) and translate the forms, buttons and messages.
2. A "farm" or "near me" filter so a Thanjavur farmer sees farm problems from Tamil Nadu first.
3. A lighter home page for slow phones (no heavy hero, text first).
Would vote for: voice typing for the story box, and an SMS or WhatsApp message when someone replies.
