# U12 Mr. Rajan — Day 5
Score: 4/10 — The Chennai Validated list and Timeline are useful for evidence, but I could not finish onboarding, so I could not propose a fix or comment. An officer also has no export, no proof and no "acknowledged by authority" status.

## What I did
1. Signed in as "Mr Rajan d3q4t". The app sent me to the /welcome onboarding page.
2. Tried to tick skills and interests (Project management, Civil engineering, Roads, Water, Government services). Every click timed out after 20s. I tried 3 times (single click, `do` batch, and again after sleep 30). Then I tried `select`, `fill` and "Roads checkbox", and all failed. Pressing Continue gave "Pick at least one skill / interest". I was stuck here.
3. Went to /validated by URL, then used the area picker on the home page ("Problems in" > "Chennai, India (6)"). The filter stuck when I returned to /validated, which showed 4 Validated Chennai problems.
4. Opened all 4 Validated problems and read their pages and Timelines:
   - Corporation water only at 4am d3q4t, /problems/4a66ac61-0265-4904-9414-c4a02c05c595. 13 people face it (needs 10), 4 written stories (needs 3). Posted 29 Nov 2026, 8:10 pm. Timeline: Validated 29 Nov, 8:51 pm. Fix #1 was an SMS alert script, proposed 8:54 pm and marked worked by one person. The page said "2h ago". No Clan. This is the best page for an officer.
   - Anganwadi meals stopped for weeks, /problems/ff38838b-be1d-4f56-af93-d57aa1243435. 15 people, 4 stories, "1d ago". Two fixes.
   - Aadhaar address change rejected again and again, /problems/03ab52fc-91fb-499b-8d79-e7f57a0bc311. 13 people, 4 stories, 1 fix.
   - Night buses skip our stop after 9pm, /problems/0ae6e746-c14e-4d0d-b6a9-fe50a307fee7. 13 people, 4 stories, 1 fix, "1d ago". Located in Chennai.
5. On every page, "I face this too", the comment box and fix buttons showed "Finish setting up your profile to join in". So I could not propose an official fix ("complaint registered, crew scheduled on <date>") or comment with a contact process.

## Problems I posted
None. I was blocked by onboarding.

## Bugs
- P0: Onboarding checkboxes cannot be selected, so a new user is blocked from joining in. Steps: sign in as a new user, open /welcome, click any skill or interest (e.g. "Roads"). The click times out after 20s, and Continue says "Pick at least one skill". I expected the box to tick. Every join action stays locked behind this. It may be the automation tool, but a real user would be stuck too. Visiting /profile/edit also redirects back to /welcome.
- P1: The Chennai filter includes problems whose location is not Chennai. Steps: pick "Chennai, India" on the home page, then open /validated. Anganwadi and Aadhaar appear in the list but their pages show location "India". I expected only Chennai problems. An officer would be sent to the wrong ward.
- P2: The Anganwadi (child meals) problem has a fix about a WhatsApp alert for when a bus leaves the depot (by Kavya). It is unrelated to the problem. The seed data may be wrong.
- P2: The Timeline has no authority or official step. It only lists posted, first "I face this too", first story, Validated and fix events. It does not say who was told or what was done.
- P3: The "Anganwadi" and "Aadhaar" Timelines were cut off in my text view after "Validated". This may be the tool, so I could not confirm that the fix events appear.
- P3: Timeline times (8:10 pm, 8:51 pm, 8:54 pm) were all within one session, but the page says "2h ago". This is not clearly wrong, but dates are shown without a timezone.

## Hard to use / confusing
- "Finish setting up your profile to join in" does not say how to finish or give a link, and the setup page is impossible to complete.
- The area list is long (about 30 cities) with counts that do not match the filtered result. Chennai shows (6), but only 4 are Validated, and the counts are not explained.
- "Validated" is shown as "13 / 10" and "4 / 3". This is clear, but the ward or area is not shown as a field.
- The home picker shows "Chennai, India" but there is no ward or locality, so I cannot filter to Ward 112.
- The font and layout seemed fine at 1280x720.

## Speed
Pages loaded fine. Only the onboarding clicks hung (20s timeouts).

## Feature ideas (max 3)
1. Officer or authority role: an "Acknowledged by authority" status with a name, department, date and reference number. It would show on the Timeline (e.g. "Complaint registered, crew scheduled 5 Dec").
2. Export: CSV or printable PDF of Validated problems for an area, with people counted, written stories, days open since Validated, and the Timeline.
3. Ward or locality filter (e.g. Ward 112) with a "days open since Validated" figure on each card, plus attached photos as proof.
I would vote for any idea that gives a proof file (photo or date) on the Timeline.

## Second session
- Welcome step finished after the tool fix (picked Project management, Civil engineering, Roads, Water). The page was briefly broken (build error in problems/[id]/solutions.tsx: "use client" not first), so I waited 60s and it recovered.
- Official fix (fix #2) on "Night buses skip our stop after 9pm" (/problems/0ae6e746-c14e-4d0d-b6a9-fe50a307fee7): forward to MTC depot manager, reference W112/BUS/date, update within 10 working days. Posted OK.
- Official fix on "Corporation water only at 4am d3q4t" (/problems/4a66ac61-0265-4904-9414-c4a02c05c595): Metro Water complaint, reference W112/WATER/date, crew visit in 7 working days. First try hit a 20s goto timeout; the retry posted (page now shows 2 solutions).
- Comment with ward office contact process (phone/WhatsApp, hours, what to send, same-day reference number) on the bus problem. It may have posted twice: my first "click::Comment" attempt seemed to post before my second "Post comment" (comments went 1 -> 3). Cosmetic duplicate, P3. Tip: the submit button is "Post comment", and "click::Comment" was silently accepted as something else.
- Still missing for an officer: my fixes look like any citizen's fix. There is no "Official / authority" badge, no status like "Acknowledged by authority", no reference-number field, no export, and no photo proof.
