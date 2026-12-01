# U28 Diya — Day 5
Score: 6 — Core flows work and the app feels fairly safe, but the city/country picker can't be used on a phone, the post form gives no confirmation (I double-posted), and there is no privacy control.

## What I did (in order)
1. Signed in (phone). The first screens were blank. The dev server showed a compile error in problems/[id]/solutions.tsx ("use client" must be first). It recovered after a few minutes without any action from me.
2. Home loaded. The /welcome page redirects to /profile because my account was already onboarded. Skills show "Web development", interests show "Transport". Neither fits me. I did not change them.
3. Opened /people. It gives a 404 "lost in space". Only /people/<id> works, and I found it by tapping a Clan member's name.
4. Opened /settings. It has Appearance (light/dark), "Your profile" (edit skills) and "community rules" numbers. There is no privacy, visibility, delete-account or block setting.
5. Opened /profile and Mr Joseph's public profile (/people/<id>). The profile shows name, skills, interests, Clans, followers and **"Problems they face"** (the 4 "I face this too" problems). So other people can see which problems I have joined. That list does not appear to be optional.
6. Posted a school problem through /problems/new with no personal details. No school name, no my name in the text.
7. Looked for the Report button. It is on profiles ("Report") and on problems and solutions ("Report this problem", "Report this solution"). I opened the problem report form (Reason box + "Send report"). I found nothing inappropriate, so I did not send a report.
8. /clans. I am already a Member of "Class 12 Science d3q4t" (3 people: Mr Joseph owner, Kavya, me). It has a General chat and a Room for the microscope problem. I asked to join "Twin Clan d2ayd". The reply was "Request sent. The Owner will decide."
9. I did not join "Mazdoor Saathi" or "Ferry Fixers". They are adult groups and I am cautious about strangers.

## Problems I posted (exact title + link path)
- "Toilets in our school have no water d3q4t" — /problems/52e43312-7250-4a65-af1e-0ae4e5b4995a
- Accidental duplicate of the same title — /problems/e5b63054-071f-493e-8c3f-2668a75c5a92 (see bug 2)

## Bugs
1. **City / Country dropdown can't be set (phone, via the test tool).** Steps: on /problems/new choose "In one city or area" or "Across one country", then try to pick a value in "City or area" or "Country". Result: the select command fails with "Element is not a <select> element", and clicking the label or option doesn't work either. Expected: I can pick Coimbatore or India. Result: I had to post as "Everywhere", so the problem doesn't show as Coimbatore. It may be a real custom-select accessibility problem. P1.
2. **Post gives no confirmation and I double-posted.** Steps: fill the form, click "Post problem". Result: the page stays on /problems/new with the draft still shown ("We kept what you typed last time on this device"), so I didn't know it worked and posted again. Profile shows "Problems posted 2". Expected: redirect to the new problem or a "Posted" message, and the draft cleared. P1. The duplicate-detection panel ("Is it one of these?") also doesn't catch my own identical post.
3. **/people returns 404.** The brief and the nav suggest it exists. Expected: a people directory, or no link to it. P2.
4. **Dev compile error at the start of the day** made every page blank (the "use client" directive in problems/[id]/solutions.tsx, plus a MIME error on _clientMiddlewareManifest.js). No error message was shown to the user, just a white page. P0 while it lasted, and it fixed itself.
5. **Requests time out under load.** goto/click hit "page.goto: Timeout 20000ms" a few times (problem page, Request to join). They worked on retry. P2.
6. **Welcome and onboarding mismatch.** I'm a Class 11 girl, but the profile shows skills "Web development" and interest "Transport" that I never chose. P3, probably seed data.

## Hard to use / confusing
- Privacy: "Problems they face" is public on my profile with no way to hide it. "I face this too" on a sensitive topic (for example toilets and hygiene for girls) is visible to every stranger who opens my profile. A 16-year-old would want a hide option.
- Settings has no account safety options: no private profile, no block user, no "who can message me", no delete account.
- I can't see what is shown publicly before I post. The warning text on the problem form is good ("don't include full name, phone number, address").
- Request to join gives no way to see whether the request is pending (the button state didn't clearly change on the next screen).
- The report form has only a free "Reason" box. No categories like bullying or inappropriate, and no confirmation about what happens next.
- Phone nav is hidden behind "Open navigation". The language buttons are only in the menu.

## Speed
- Home and /clans were OK. Problem pages and clan pages were slow or timed out several times (over 20 s) in the middle of the day.
- The first 10+ minutes had blank pages because of the compile error.

## Feature ideas (max 3)
1. Privacy toggle: hide "Problems they face" and my profile from non-Clan members. Under-18 accounts should default to private.
2. Show a "Posted!" confirmation and clear the draft. Warn before posting a near-identical title.
3. School/student verified Clans, with a "student safe" mode where only members can see my name.
I would vote for the "Is it one of these?" duplicate suggestions (already there) and a proper Report with categories.

## Do I feel safe?
Mostly yes, with reservations. I posted without personal details, the Report buttons are everywhere (problems, solutions, profiles), and Clans need owner approval. I saw nothing rude or inappropriate. But my "I face this too" list is public, strangers can open my profile, and there are no block or privacy settings, so I would not use my real name or school here yet. I'd give it a 6 out of 10 for safety.
