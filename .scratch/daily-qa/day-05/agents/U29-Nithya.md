# U29 Nithya — Day 5
Score: 6/10 — Strong brand and clear form copy, but the home hero and Universe screenshot as empty black, the "scope" choice could not be selected, and the phone first-screen shows no content.

## What I did (in order)
1. Signed in. Home on desktop: the hero is almost all black with a few white rectangles. Problem titles under the headings are only reachable by scrolling.
2. Visited /problems/new, /clans, /treasure-hunt, /universe, /pulse, /notifications, /settings on desktop and took screenshots (u29-*.png in shots/).
3. Filled the post form in one `do` command. Draft restore ("We kept what you typed last time") worked after a crash.
4. Tried to pick "In one city or area": click timed out after 20s (twice).
5. Posted the problem (as "Everywhere") and opened the problem page.
6. Repeated home, problem page, post form and Clans with `--phone` and with `--dark` (separate commands).
7. The dev server went down (ERR_CONNECTION_REFUSED) twice for several minutes. I waited and retried. Pages also took very long under load.

## Problems I posted
- "Night buses skip stops when a woman is waiting alone d3q4t" → /problems/bae8b008-81c9-40d6-b780-f2d562c6dee5 (tags buses, safety, women; every week; high impact)

## Bugs
- P2: Scope radio "In one city or area" cannot be clicked. Steps: /problems/new, `click::In one city or area`. Result: Timeout 20000ms, "Everywhere" stays selected. Expected: the radio selects and a city field appears. The problem is about the Chennai 29C route, but it went live as "Everywhere", which hides it from city filters and from the "Chennai" list. Likely the radio card is covered by another element or the input is visually hidden without a working label.
- P2: Universe (/universe) renders a fully black canvas in my screenshot, with only the HUD (counts, Network/Earth, E-universe/Prism/Synapse/Bubbles). No nodes visible. Could be headless WebGL, but there is no fallback or "loading universe" text.
- P2: Home hero on desktop (3D Problem Universe) shows blurry black with a few tiny white slivers and no readable problem cards at first screen. Also the bottom-left black pill is empty.
- P3: Treasure Hunt list area is a large empty grey rounded box under the hero (skeleton or empty state, no text). The user cannot tell if it is loading or if there are no jobs.
- P3: Dark mode on phone: home screenshot was a blank dark page below the header (content not rendered at capture time).
- P3: Form validation on submit lists all errors at once (fine), but the error text sits between fields and the page does not scroll to the first error (needs checking on phone).
- P1 (env): The server was unreachable twice, and killed browser runs left a stale profile lock ("ProcessSingleton") that blocked my next command.

## Hard to use / confusing (concrete design changes)
1. Phone home first screen shows no problems at all. The hero uses the full viewport height and the ticker is all that peeks out. Change: cap the hero at about 70vh on phones and show the top 2 trending Problem cards (title, "13 people face this") peeking above the fold. Why: the app's value is the Problems, and users on a bus will scroll once and leave.
2. Problem page on phone: the dark hero consumes the entire first screen (title, meta, tags, Share, the Validated progress card). The description and the main action "I face this too" are below the fold. Change: move "I face this too" into the hero beside Share as the primary filled button, and put the progress card below the description (or collapse it to one line "0/10 face it · 0/3 stories"). Why: the single key action should not need scrolling.
3. Problem page share row: on desktop WhatsApp and Copy link are shown, but on phone only Share and Edit problem. Edit sits with equal weight to Share. Change: make Edit a small text/icon button for the owner only, and keep the WhatsApp button on phone (the main sharing channel in India).
4. Post form: "Everywhere / One country / One city" is a required decision hidden at the bottom with a default of Everywhere. Change: place it right after the title, as a segmented control with a city search that appears inline, and default to the user's city when known. For safety problems like mine, location is the entire point.
5. Post form is a long single column with no progress. Change: add a sticky bottom "Post problem" bar on phone and mark required fields with a small "required" label (only "optional" is marked today, which is inverted logic). Group "How often / How big" in two columns on desktop.
6. Post form inputs are very pale on cream cards and in dark mode have near-invisible borders (field borders are about 1.2:1 against the card). Change: raise the border to a stronger neutral and add a visible focus ring colour for accessibility.
7. Dark mode: the bright yellow/orange page heroes (Post, Clans) stay fully saturated while the rest goes dark, so the page glares at night. Change: tone hero gradients down about 40% in dark mode (deeper amber, not #FFD60A), keep the text contrast.
8. Clans on phone: the search placeholder is cut ("Search Clans by name or v…"). Change: shorten to "Search Clans". The first Clan card title wraps under the Next.js dev badge and the card is tilted, which reads like a layout bug; remove the tilt on phones.
9. Nav on desktop: "Treasure" is vague next to "Trending"/"Validated". Change: label it "Treasure Hunt" or add a small "paid" badge. The avatar button gives no clue it is the account menu (no chevron).
10. Pulse: the funnel "Solved 0" with an empty bar and "Paid jobs done 1" are fine, but numbers like "4 Clans" on Pulse versus "2 Clans" in the Universe HUD are inconsistent. Pick one definition (Clans with a Room vs all) and label it.
11. Notifications: the empty state is good (clear icon, one sentence). But the Tell me when panel is right beside it with 7 identical orange toggles; Change: group by "About my problems / About Clans / About solutions" with sub headings.
12. Wording: "Precious Problem" (Treasure Hunt) is cute but unclear; use "Paid Problem" in the button and keep the brand word in the hero. "Everywhere" on a problem should read "Not tied to a place" to avoid sounding like a claim.
13. Safety content: no way to mark a post as safety-sensitive, hide my name, or see a "report" on the problem page. For a women's safety post, offer "Post anonymously" on the form.

## Speed
- Under load, simple pages took 20 to 60 seconds and one `do` command exceeded 120s. Server down twice.
- Home and Universe feel heavy (3D). Screenshots of / taken immediately showed incomplete rendering.
- The post-problem submit itself was quick.

## Feature ideas (max 3) and which I'd vote for
1. Anonymous / first-name-only posting with "women-only comments" option for safety problems.
2. "Near me" filter with a map pin for stop or route (bus number field), so problems like mine cluster by route.
3. Time-of-day tag on problems (e.g. "after 9pm") shown as a chip.
Would vote for: gig workers' "report app outage" idea, and the "scam check" tool (Ananya's "No quick way to check if a job message is a scam").
