# U30 Rahul — Day 5
Score: 7 — Posting, fixing, comments and 404s all work. Draft restore and form commands behaved oddly, and the app dropped out once.

## What I did (in order)
1. Signed in as Rahul d3q4t. Home showed my earlier problem "College results website crashes every results day d3q4t" (54m ago).
2. Opened that problem. My earlier fix (a results mirror) has 2 stars (Diya and Kavya, via Notifications). 4 people face the problem. Nobody commented on the fix or said they tried it.
3. Posted the new problem "IRCTC Tatkal booking page shows 'Error 502 Bad Gateway' at 10:00 sharp".
4. Proposed a fix with a link (https://support.google.com/chrome/answer/100057) on Lakshmi's "Pension status website only works on a computer d3q4t". It now shows "1 solution".
5. Poked at edges:
   - /problems/does-not-exist, an all-zero UUID, and a UUID ending in %00 all show a clean 404 ("lost in space") with a Back to Discover link.
   - I posted a comment with emoji, a literal `<script>alert(1)</script>` and 3000 "A" characters. It was accepted and shown as plain text, not run.
6. Tried a second fix with the bad link "htp:/bad link". The command hung for more than 120s, so I didn't see the result.
7. Checked Notifications: 6 unread, all about my college-results problem (4 "faces this too", 2 stars).

## Problems I posted
- "IRCTC Tatkal booking page shows 'Error 502 Bad Gateway' at 10:00 sharp" -> /problems/cb8902fe-edb7-4971-a045-8aeb0f686cf9
- Earlier one: "College results website crashes every results day d3q4t" -> /problems/0b043262-df2f-4089-818e-b6a6054af0ff

## Bugs
- P2: The server briefly went down (ERR_CONNECTION_REFUSED on localhost:3400) right after I posted the 3000-character comment with the script tag. It came back within about 20 seconds. The comment was saved. I don't know whether my comment caused the outage or someone else's action did.
- P2: A solution with a bad link ("htp:/bad link") made the browse command hang for more than 2 minutes. I expected a validation message such as "links must start with https://". I only tried it once, so I can't say whether it's the app or the tool.
- P3: The new-problem form has a "We kept what you typed last time" draft. After a failed submit, clicking "Post problem" in a separate command showed validation errors ("Title needs at least 5 characters") even though `look` showed the draft values in the fields. The restored draft doesn't seem to reach the form's real state. My first `do` also left a draft behind even though it failed.
- P3: The solution page (/problems/e0eb74e8-…) printed duplicate H2 headings ("0 solutions" twice, "Clans working on this" twice) in the page scan. This may be a hidden mobile/desktop duplicate.
- P3: A comment's Edit and Delete button names are cut off at about 40 characters ("Edit comment: Emoji test … <script>aler"). Fine, but screen readers read raw text.
- P3: My college problem says "Solved when: 2/3 people who face it · 0/15 others". My own page says "4 people face this" with "People who face it 4 / 10" and 1 written experience, and the home page says "4 people fa…". The solved rule and the validated rule use different thresholds, which is confusing.
- P3: The home page says "102 problems shared" and "324 I face this too", but "Fix it" says "Coming next: propose solutions". Solutions already exist, so this text is out of date.

## Hard to use / confusing
- The solution box ("Propose a solution") is on the page without any link to the problem's creator. As a fixer I couldn't see which fixes had actually been tried, only star counts.
- "Your experience (optional)" and the "I face this too" button are hidden on my own problem ("You posted this problem, so others say whether they face it"). That's fine, but there's no way to see who tried my fix.
- The fix form doesn't say that links must start with https:// until I got it wrong.
- The long comment rendered as one unbroken line. I couldn't tell whether it wraps or overflows (text-only view).

## Speed
- Every page loaded within a few seconds, except the bad-link solution submit (more than 2 min) and the short outage.

## Feature ideas (max 3)
1. Let a fix author mark "I tried this" or "Did it work for you?" as a yes/no from the people who face the problem, with a count. That answers "did people try my fix?" directly.
2. Warn when a link isn't https:// before submit, with a link checker that shows whether the URL loads.
3. A "status page" tag or auto-linking of known portals (IRCTC, EPFO, etc.) so people can find all problems about one site.
Would vote for: a notification when someone comments on my fix.

## Follow-up
- Bad link retry (one `do` command on the Pension problem, link "htp:/bad link"): it returned within seconds with "Links must start with https://." under the Links box, and no solution was added. The earlier hang was the server crash, not the app's link check. Fixed.
- IRCTC problem timeline: a "Timeline" section shows "Rahul d3q4t posted it, 29 Nov 2026, 10:11 pm". The time is consistent with the other timelines that day (the pension problem was 9:02 pm, about 1h earlier). My comment and later events don't appear in it, which is fine.
- Supporting software problems:
  - "No quick way to check if a job message is a scam d3q4t": "You face this too." The count went from 4 to 5 (with my story). Worked.
  - "No simple app to keep my shop's credit book d3q4t": the first attempt hung past 120s and the count stayed at 4 with the button still showing "I face this too". The result is unconfirmed; I treat it as not registered.
  - "Gig workers lose pay when the app goes down": two attempts, one with a page-load timeout. The count stayed 13 and no success message appeared. The result is unconfirmed.
- New bug (P2): "I face this too" with a story on busy problems (credit book, gig workers) is slow or silent. There is no success or failure message and the count doesn't change, so I can't tell whether it saved.
