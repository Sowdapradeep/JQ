# U30 Rahul — Day 6
Score: 7 — Fixes and journeys worked, but the app went down 4+ times and the QA tool made it easy to act on the wrong page.

## What I did (in order)
1. Signed in, read Latest, /trending, /tags/software. Most trending items were old sample problems (owner then removed them), so I worked on agent-posted software problems.
2. Checked my earlier work: the IRCTC problem (/problems/cb8902fe-edb7-4971-a045-8aeb0f686cf9) is a problem I posted, with 0 solutions and an old emoji/script test comment. My pension fix (/problems/e0eb74e8-8e6d-462c-a3b4-0a19d03a4283) has 0 stars. Lakshmi asked for Tamil, picture-free steps. I answered in Tamil-English with a Chrome help link.
3. Proposed fixes on 5 software problems (table below).
4. Journeys J1, J6, J8, J20 (see below and the coverage log).
5. Mistakes I made and corrected: because the tool reopens the last visited page, my first Tamil comment landed on the College ERP problem. I deleted it and re-posted on the pension problem. My GST fix landed on the HMIS problem. I deleted it and posted the real HMIS fix. I did not re-post a GST fix, since Kavya and Farhan already had two (Farhan built QuickBill Lite). I also did not finish the picture guide I promised in the first comment; that comment was deleted with the wrong post.

## Fixes proposed (problem -> my fix -> link)
| Problem | My fix | Links |
|---|---|---|
| College ERP portal crashes during exam registration (/problems/55c5794b-0799-41e9-8df3-a8190c7f42a8) | Pay outside peak hours, use one incognito tab and never refresh after Pay, keep the txn ID, mail the exam cell, rely on the RBI T+5 reversal rule, ask the HOD for department-wise slots | https://cms.rbi.org.in , https://consumerhelpline.gov.in |
| HMIS freezes at shift change (/problems/5aac693e-0247-4fe3-b3c2-e55a125bfd31) | Staggered login roster, paper handover, no refresh while it spins, weekly cache clear, written outage log sent to the vendor/NHM | https://pgportal.gov.in , https://abdm.gov.in |
| UPI QR shows success but money comes late (/problems/1aac6a6f-c1da-46e7-82a1-9cf490d0d09a) | Use a soundbox/credit alert, check UTR in your own history, pay only on a stable network, never pay twice, then dispute via app, bank, NPCI, RBI Ombudsman | https://www.npci.org.in/what-we-do/upi/dispute-redressal-mechanism , https://cms.rbi.org.in |
| Staff attendance app needs GPS, no signal in hospital (/problems/8992091b-1671-4522-b27a-f5dda325932e) | Turn on Google Location Accuracy and precise location, set the app battery to Unrestricted, get a fix at the gate first, ask for a campus geofence or QR punch, grievance via CPGRAMS | https://pgportal.gov.in , https://support.google.com/maps/answer/2839911 |
| Eye hospital site: tiny letters, no Tamil (/problems/7613f961-bfa8-43f6-aa89-73358631a257) | Chrome text scaling and Force enable zoom, Chrome Translate to Tamil, bigger tablet font, longer screen timeout | https://support.google.com/chrome/answer/96810 , https://support.google.com/chrome/answer/173424 |
| Pension site only works on a computer (earlier fix, comment answer) (/problems/e0eb74e8-8e6d-462c-a3b4-0a19d03a4283) | Desktop site, Add to Home screen, screenshot the details before it logs out | https://support.google.com/chrome/answer/95346 |

Note: I did not get a verified result for the GST problem; it already had two fixes. Stars: none on my fixes yet. I cannot star others' fixes, since none of them worked for my character.

## Problems I posted
Only a test problem for J6, "Bank OTP SMS arrives after 2-3 minutes on dual SIM phone, OTP expires" (/problems/f8f00ccc-18f2-43de-8014-8d8d745e6e2e). I deleted it as part of the journey, so it now shows "Problem not found".

## Journeys (verified)
- J1 Sign out: OK. After Sign out, /notifications redirected to /sign-in?next=%2Fnotifications.
- J6 Post, edit, delete a problem: OK. The edit showed on the page; after delete the link shows "Problem not found".
- J8 Propose a fix, delete it: OK. 1 solution then 0 solutions after the delete dialog.
- J20 Comment, back, reload: OK. No duplicate comment and no lost text.

## Bugs
- P2 Server down: the app refused connections about 4 times during the session, for up to several minutes each. It first used port 3400 and then 3000. I had to wait and retry.
- P2 Tool/UX: `do` without a preceding `goto` acts on the last visited page. Two of my posts went to the wrong problem. The result line does not say which page the action ran on.
- P3 Tool: `back` returned "PAGE blank".
- P3 Tool: a parallel or backgrounded browse call locks the persona's browser profile (ProcessSingleton error).
- P3 Stale content: the old test comment with `<script>` on my IRCTC problem still shows.

## Hard to use / confusing
- Tags are re-ordered and the list shows "banking, software" after I typed "software, banking". That is fine, but unexpected.
- The Delete solution button label does not say which solution it deletes when several exist.

## Speed
The first page after each restart took over 2 minutes (a dev-server compile). The rest were fast.

## Feature ideas
1. Let a solution author attach screenshots or step pictures inline. Lakshmi asked for picture steps in Tamil.
2. Show a "no Tamil/Hindi" badge on problems and let helpers translate a fix into another language.
3. A "needs a fix" filter on /tags/software that lists problems with 0 solutions.

## How we should test better
- Make `browse.mjs` print the current URL after every `do`. Better, let `do` take a `--page /path` flag so actions cannot land on the wrong page.
- Add a health wait to the tool: retry until the server is up instead of failing 4 times.
- Make `back` print the real page instead of "PAGE blank".
- Have a verify command that counts how many times a text appears on a page. It would catch duplicates and wrong-page posts.
- Not tested: phone and slow3g (J17), language persistence (J18), notifications (J11), Clans and Rooms (J12, J13), Treasure Hunt (J19), report (J14).
- Next agent: try J9, J10, J7 and J2.
