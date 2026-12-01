# U19 Vikram — Day 5
Score: 6 — Keyboard-only and screen-reader basics work (labels, announced messages, Timeline readable), but the country dropdown is hard to reach, the app crashed on first load, and some actions give no spoken confirmation.

## What I did (in order, with the problem titles and the time if you saw it)
1. Signed in. The home page loaded, but the console showed hundreds of build errors from `problems/[id]/solutions.tsx` ("use client" must be first). `/problems/new` came up completely blank (empty title, no headings, no buttons) for the first minute. After about 45 s it recovered.
2. Posted my problem "Government websites are not usable by blind people: captcha has no audio option" (Across one country, India, every week, high impact). Time 10:43 pm, 29 Nov 2026.
3. Opened /tags/accessibility (4 problems) and /tags/blind (1 problem, mine).
4. "I face this too" on "Government offices have no ramps" using only the keyboard: clicked into the story field, typed, `press Tab`, `press Enter`. It worked and announced "You face this too."; heading changed to "1 person faces this".
5. "I face this too" on "Bank branch has no wheelchair access" with my story (ATMs without audio). It worked and announced "You face this too."
6. Proposed a fix on my own problem (Be My Eyes for the captcha image, a complaint under the RPwD Act, and a request for audio captcha or OTP-only login). It was added as fix #1 at 10:47 pm.
7. Starred fix #1 on "Aadhaar address change rejected again and again" (it has 5 stars). The button changed to "Starred".
8. Checked Timeline on three problems.

## Problems I posted (exact title + link path)
- Government websites are not usable by blind people: captcha has no audio option — /problems/01ca5865-5d04-4c74-b166-c9794d8bf21d

## Bugs (each: steps, what happened, what I expected, severity P0-P3)
- P1 Blank pages during the dev build error. Steps: sign in, `goto /problems/new`. The page title, headings and fields were all empty and only a console error appeared. Expected a working form or an error page. A screen reader user would hear nothing.
- P2 Country dropdown is hard to reach. On /problems/new, choose "Across one country". The label "Country" collides with the radio "Across one country". `select::Country::India` failed with "not a <select> element", and clicking "India" failed. I could only reach it with the keyboard: Tab to the select, then type "I" repeatedly. Typing "I" lands on Indonesia, India, Iran, Italy in turn. Expected the select to be focusable by its own name. After choosing "Across one country", focus should move to the Country field or a message should announce that it appeared.
- P2 Choosing "Across one country" or "In one city" without a country gives "Choose the country." in a message. It is announced, but it does not say which field. Focus did not go to the field. Also, all my typed fields were kept, which is good, and a "We kept what you typed last time" message appeared, which is good.
- P2 No spoken confirmation after "Propose solution" or "Star". No MESSAGES line was shown, only a changed heading ("1 solution") and a changed button name ("Starred"). The "I face this too" and "post problem" flows did announce.
- P3 Duplicate headings. On a problem with a solution (the Aadhaar one) the headings "Timeline" and "Survivors" appear twice in the heading list. Navigating by H would hear them twice.
- P3 Unlabelled number next to a solution. On my solution a bare "0" appears before the author name, with no label (probably the star count). Expected "0 stars".
- P3 The author of a fix is listed under "Survivors" the moment they propose it, though nobody has said it worked. The label is misleading.
- P3 Heading levels. On the home page, the "latest problems" entries are H2 under an H2, but the "we wanna fix what bugs you" cards are H3. Inconsistent levels.

## Hard to use / confusing (UI criticism welcome)
- Timeline (checked): a heading "Timeline" followed by one line per event, such as "Vikram d3q4t posted it / 29 Nov 2026, 10:43 pm". The times are full, readable dates with am/pm, which is good. The browse tool does not show list roles, so I cannot confirm whether it is a real ordered list (ol/li) or only text lines. Please make sure it is an `<ol>` with `<time datetime>`. On seeded problems every event shows the same time ("28 Nov 2026, 8:26 pm"), so the order is only clear from the list.
- Feed cards use "1d ago", "just now", "6m ago". These are fine but give no exact time for a screen reader. Add a title or visually hidden full date.
- Link text is unclear. The link "I face this too ↓" is an in-page jump, not an action, and sits next to the real button "I face this too". The button and link have the same name, which is confusing.
- The "PROBLEMS" breadcrumb link at the top of a problem page, and the link names on home cards, read as "HEALTH HOSPITALS QUEUES Hospital queues start at 5am 15 PEOPLE FACE THIS" — one long name for a link. Annoying to hear on every card.
- The home page repeats the ticker items ("POST A PROBLEM / I FACE THIS TOO ...") twice, so the text is read twice.
- Two-step things I liked: the "Your problem is live" message with a clear next step; the "Undo "I face this too"" button; field hints in the New problem form.

## Speed (pages that felt slow)
- First load of the home page and /problems/new after sign-in was very slow and broken, as above. After the recovery everything was fast.

## Feature ideas (max 3) and which other ideas you'd vote for
1. Accessibility self-check at post time: a field "Is there a non-visual way to do this?", and a tag suggestion such as "accessibility".
2. Optional audio/voice entry for the story, for people who find typing slow. Also announce a polite live region "Fix added" and "Starred, 6 stars" after each action.
3. A "skip to main content" link and landmarks (main/nav) that are verifiable — the tool shows no landmarks on /problems/new, so I could not check that one exists.
I would vote for any idea that makes the Country picker a normal searchable list.
