# X6 Revathi — accessibility, design, Tamil/Hindi — expert review

Persona: Revathi, 31, accessibility and UX auditor, Tamil speaker, cheap Android phone.
Accounts used (the tool keeps device flags per persona, so each device had its own account):
`Revathi X6 d3q4t` (desktop 1366x860), `Revathi X6 Phone d3q4t` (--phone), `Revathi X6 Slow d3q4t` (--phone --slow3g), `Revathi X6 Dark d3q4t` (--dark), `Revathi X6 Tamil d3q4t` (language தமிழ்), `Revathi X6 Hindi d3q4t` (language हिन्दी), `Revathi X6 Anon d3q4t` (never signed in).
Screenshots: `P:/project/connectify-ui/.scratch/daily-qa/day-06/shots/X6-*` (prefix `dt-` desktop, `ph-` phone, `dk-` dark, `ta-` Tamil).

## Coverage map

| Screen | Desktop | Phone | Slow 3G | Dark | Tamil | Hindi | Keyboard | Empty/error |
|---|---|---|---|---|---|---|---|---|
| Welcome (onboarding) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ "Pick at least one skill/interest" |
| Home `/` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ skip link | – |
| Trending / Validated / For you | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ skip link → tabs | – |
| Problem page | ✓ | ✓ | ✓ (I face this too + Undo) | ✓ | ✓ | ✓ | – | ✓ 404 "lost in space" |
| Post a problem | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ selects, radios and submit by keyboard | ✓ empty and too-short errors |
| Edit problem | ✓ | – | – | – | – | – | – | – |
| Clans list / Clan page / New clan | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ "This Clan hasn't taken on a problem yet", clan 404 |
| Room chat / tasks / files | ✓ (Tamil chat message; task To Do→Doing→Done) | ✗ (phone account is not a clan member) | – | – | – | – | – | ✓ "No messages yet", "No files yet" |
| Treasure Hunt list + detail | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – |
| Universe network + Earth | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – |
| Pulse | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – |
| Notifications | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ "No notifications yet." |
| Profile | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ zero states |
| Settings | ✓ | ✓ | – | ✓ | ✓ | ✓ | – | – |
| Sign-in (signed out) | ✓ | – | – | – | – | – | – | ✓ signed-out redirects for /notifications, /problems/new, /profile, room |
| Search (Ctrl K) | ✓ | – | – | – | – | – | ✓ Ctrl+K, type, Enter | – |

Not tested, and why:
- **Focus ring visibility**: each tool command opens a new browser, so a screenshot cannot show where the focus is after Tab. I checked focus order only by what Enter opened, or where typed letters landed.
- **Screen reader output**: the tool shows names and headings, but not ARIA states (aria-pressed, aria-invalid, aria-describedby), landmarks or live regions other than role=alert and role=status.
- **Colour contrast numbers**: judged by eye from the screenshots only.
- **Phone room**: I would need the phone account to join a Clan. Skipped because of time.

## Bugs

| ID | Status | Sev | Steps (exact commands) | Expected | Actual | Evidence |
|---|---|---|---|---|---|---|
| X6-1 | CONFIRMED | P2 | `signin` as "Revathi X6 Tamil d3q4t", click தமிழ், then `goto` each page. Repeated with the Hindi account. | Tamil/Hindi users see the app's own words in their language | `[language: ta]` stays on, but only these are translated: header nav, feed tabs and filter, card meta, problem page body and post form fields. The rest stays English. Full list in "Tamil / Hindi coverage" below. Hindi has the same gaps. | `shots/X6-ta-trending.png`, `shots/X6-ta-welcome.png` |
| X6-2 | CONFIRMED | P2 | Tamil account, desktop 1366px: `goto /welcome?next=/` then `goto /trending`, then `screenshot` | The header fits | The Tamil nav labels are longer, so the header runs past the right edge. The theme toggle is half hidden, "+ Post a problem" is cut to a "+" at the screen edge, and the "Ctrl K" badge wraps onto 2 lines. Seen on 2 pages. | `shots/X6-ta-welcome.png`, `shots/X6-ta-trending.png` |
| X6-3 | CONFIRMED | P2 | `goto /problems/7613f961-…` and `goto /problems/0b043262-…`, read the WhatsApp link | The share text has a full link, `https://<site>/problems/<id>` | The link in the share text has no domain: `…say so on Connectify: /problems/7613f961-…`. In WhatsApp this cannot be tapped, so the whole "share with people who face it" plan breaks. (It may be a missing site-URL setting in this environment.) | tool output, 2 problems |
| X6-4 | CONFIRMED | P2 | `--phone`: `goto /universe`, `screenshot`; `goto /universe?view=earth`, `screenshot` (twice, 2 accounts) | Controls do not cover each other | **Network**: the Network/Earth switch sits on top of the "PROBLEM UNIVERSE" title and the counts line ("47 problems · 64 … clans" is hidden). The bottom "Look" bar covers the Tags/Problems/Clans/People legend and the fit-to-screen button. Tag labels are cut at the right edge (#government-serv…). **Earth**: the legend pill covers "Back to Connectify" ("…oss a country · 4"). On slow 3G the network canvas stayed fully black. | `shots/X6-ph-10_universe.png`, `shots/X6-11-universe-phone2.png`, `shots/X6-ph-11_universe_view_earth.png` |
| X6-5 | CONFIRMED | P3 | `goto` the room chat, `/tasks` and `/files` | The browser tab title names the room | The tab title on all 3 room pages is the generic "Connectify — Real problems. Solved together.". Screen reader users and anyone with many tabs open cannot tell them apart. The `/treasure` 404 page also uses the generic title, while other 404s say "Problem not found". | tool output |
| X6-6 | CONFIRMED | P3 | `goto /problems/7613f961-…` (2 solutions) | Each solution's buttons say which solution they act on | Every solution has buttons with the same names, "Star" and "Report this solution". A screen reader user cannot tell which one they are starring. Task-board buttons do this well (`Move "<task>" forward`). | tool BUTTONS list (en/ta/hi loads) |
| X6-7 | CONFIRMED | P3 | Desktop: `goto /universe` (3 times during the session) | Counts match other pages, or say what they count | The header said "1 clans" (wrong plural). Later it said "5 clans · 36 people", while Pulse and /clans showed 12 clans and 50 people at the same moment. It probably counts only clans and people linked to problems, but the label does not say so. | `shots/X6-02-universe.png` |
| X6-8 | CONFIRMED | P3 | Tamil or Hindi account: `do "goto::/welcome?next=/" "click::தமிழ்"`, then `goto /welcome?next=/` again | Onboarding is in the language just chosen | The whole welcome page stays English: "welcome to connectify.", "your skills", all 16 skills, all 16 interests, "Continue". Only the header changes. This is the first screen a Tamil-only user sees. | `shots/X6-ta-welcome.png` |
| X6-9 | CONFIRMED | P3 | `goto /profile` (en, ta, hi) | Your own profile talks to you | It says "Problems they face 0" and "Hasn't said “I face this too” yet." in the third person, on your own profile. | tool output |
| X6-10 | CONFIRMED | P3 | `goto /problems/new`, choose "In one city or area" or "Across one country" | Lists are easy to scan and to type into | The countries are sorted by ISO code, not by name ("Colombia, Germany, Egypt, Spain, Ethiopia, France, United Kingdom"). The cities have no country groups ("Buenos Aires, Sydney, Dhaka … Accra, Jakarta, Ahmedabad…"). I used keyboard type-ahead to pick India and the city became **Accra, Ghana**; my problem went live with that location until I edited it. | `shots/X6-09-tamil-problem.png` |
| X6-11 | SUSPECTED | P3 | `do "goto::/problems/new" "click::Post problem" "press::X" "press::Y" "press::Z"` | Focus moves to the first error, and errors are announced | The errors appear in the text, but are not role=alert or role=status (MESSAGES is empty). The typed letters landed in no field, so focus stayed on the button. A blind user hears nothing after pressing "Post problem". | tool output |
| X6-12 | SUSPECTED | P3 | `goto /settings` in light, then in dark | The theme you are using shows as selected | Neither Appearance card shows a selected state. In dark mode the **Light** card is the bright one and looks selected. | `shots/X6-dt-8_settings.png`, `shots/X6-dk-15_settings.png` |
| X6-13 | SUSPECTED | P3 | Slow-3G phone: Undo "I face this too"; desktop: Edit problem → Save changes | Feedback is the same both ways | "I face this too" shows the status "You face this too.". Undo and Save changes show no message: the count just changes, or you land on the page. | tool output |
| X6-14 | SUSPECTED | P3 | First visit to a new room while the server was busy (`goto` timed out) | Heading renders | The H1 was drawn as broken white glyph pieces. A later load was fine, so this is probably a font or slow-load glitch. | `shots/X6-06-room.png` vs `shots/X6-07-room2.png` |
| X6-15 | SUSPECTED | P3 | `--phone --slow3g`: `goto /problems/7613f961-…` | Page usable in under 20 s | One load went past the tool's 20 s limit; other loads took 13 to 34 s including browser start. The problem page is the heaviest page. | tool output |

Totals: 10 CONFIRMED (4 × P2, 6 × P3) and 5 SUSPECTED (all P3).

## Tamil / Hindi coverage: English strings still showing, per page (Tamil and Hindi are the same)

- **All pages, header**: aria-labels "Jump to… (Ctrl K)", "Notifications", "Toggle colour theme", "Account menu for …", "Open navigation". Every page H1 and eyebrow label is English: "trending right now.", "LAST 7 DAYS", "what's bugging you?", "find your clan.", "paid work, real fixes.", "the community's pulse.", "what's new.", "make it yours.", "picked for you.", "start a clan.", "come on in.". The page `<title>` is also English ("Trending · Connectify", etc.).
- **Welcome**: everything except the header (see X6-8).
- **Home**: "real problems, solved together.", the hero paragraph, "Share your problem", "Explore the universe", the marquee "POST A PROBLEM · I FACE THIS TOO · GET VALIDATED · FORM A CLAN · OPEN A ROOM · SHIP A SOLUTION · BECOME A SURVIVOR", "I WANT TO", "Share a problem / Help solve one / Build with a Clan" and their 3 descriptions, "we wanna fix what bugs you.", "The problems the community is most active on this week…", "See everything trending", "PEOPLE FACE THIS" / "PERSON FACES THIS", "DRAG", "PROBLEMS DESERVE MORE THAN A POST." and its paragraph, "PROBLEMS SHARED", "“I FACE THIS TOO”", "CLANS ON THE CASE", "from ugh to fixed.", "HOW IT WORKS", "post it / prove it / team up / fix it" and their texts, "latest problems", "Fresh from the community…", all 6 FAQ questions. The tag chips on carousel cards are upper-case English ("WATER", "SOFTWARE").
- **Trending / Validated / For you**: hero paragraph ("What the community is most active on…", "Problems from people and tags you follow first…"), the "How it works" side card and its 3 lines.
- **Problem page**: "WhatsApp", "ON THE WAY TO VALIDATED", "People who face it", "Written experiences", "Report", "Files (optional): photos, documents, up to 5, 10 MB each", "Add a comment", "Post comment", the timeline sentences ("… posted it", "… was the first to say “I face this too”", "… shared the first story of what happened", "… proposed fix #1", "… started working on it"), the aria labels "Report this problem" and "Report this solution", and the WhatsApp share text ("Do you face this too? … say so on Connectify").
- **Post a problem**: "NEW PROBLEM", "what's bugging you?", the hero paragraph, the whole "a post that gets help" card ("Name it plainly", "Say who it hurts", "Show the workaround" and their texts). The form fields themselves are translated.
- **Clans**: "CLANS", "find your clan.", intro paragraph, "Create a Clan", "Search Clans", "Search", "1 PERSON" / "3 PEOPLE".
- **Clan page**: "1 PERSON · OWNER: …", "Request to join", "Problems we're working on", "Rooms", "Only members can see Rooms…", "TREASURY", "Starred Survivor wins", "Solutions proposed", "Paid jobs done", "Members", "OWNER", "No Members yet besides the Owner.", "This Clan hasn't taken on a problem yet.", "Change picture".
- **New Clan**: "NEW CLAN", "start a clan.", "You become its Owner…", "Clan name", "Short and memorable…", "What is the Clan about? (optional)", "Avatar image link (optional)", "Create Clan".
- **Room**: "LIVE", "Propose a solution", "Open the Problem", "Chat / Tasks / Files", "No messages yet. Say hello.", "Message", "Send", "New task", "Assign to", "Nobody yet", "Add task", "To Do / Doing / Done", "Not assigned", "Edit", "Delete", "Share a file", "Images, PDFs, text…", "Upload", "No files yet." (seen in English; not re-checked in Tamil).
- **Treasure Hunt list + detail**: the whole page: "TREASURE HUNT", "paid work, real fixes.", intro, "The reward is paid by the poster outside Connectify…", "Post a Precious Problem", "OPEN FOR APPLICATIONS", "COMPLETED", "· N APPLICATIONS", "POSTED BY", "Verified account", "REWARD", "Your application", "You haven't applied.", "Apply for this work", "Apply", "Report this Precious Problem".
- **Universe**: "PROBLEM UNIVERSE", "N problems · N tags · N people · N clans", "Tags / Problems / Clans / People", "Network / Earth", "Look", "E-universe / Prism / Synapse / Bubbles", "Find a problem, tag or person", "Back to Connectify", "Zoom in / Zoom out / Fit to screen", Earth legend "In a city · / Across a country · / Everywhere ·", and the "(Everywhere)" suffixes.
- **Pulse**: the whole page: "LIVE", "the community's pulse.", intro, "Live: updates every few seconds", the 6 stat labels, "From posted to solved", "Posted / Validated / Being solved / Solved", "Happening now", every activity sentence ("… faces “…” too", "… proposed a fix for", "… started the Clan", "… starred a fix for", "… says the fix … worked"), and "just now / N min ago".
- **Notifications**: the whole page, including all 13 "Tell me when" switch labels, "All caught up", "No notifications yet.", "Join requests, new solutions, stars and comments show up here."
- **Profile**: "MEMBER", "0 FOLLOWERS · 0 FOLLOWING", "My problems and public profile", "Sign out", "Skills and interests", "Edit", "SKILLS", "INTERESTS", the skill and interest names, "Your Clans", "You're not in a Clan yet. Find one or start your own.", "Problems posted", "No problems posted yet.", "Problems they face", "Hasn't said “I face this too” yet.", "TREASURY", "FOLLOWERS", "FOLLOWING", "TAGS FOLLOWED", "Nobody yet."
- **Settings**: the whole page: "SETTINGS", "make it yours.", intro, "Appearance", "Saved on this device.", "Light / Cream paper, warm ink", "Dark / Warm black, soft light", "Your profile", "Your skills and interests shape the Problems you see.", "Edit skills & interests", "Open my profile", "community rules", "The same numbers the app uses…", and the 4 rule labels.
- **Sign-in**: "WELCOME BACK", "come on in.", intro, "Sign in", "Use the account you already have…", "Continue with Google/GitHub", the age notice (checked in English only).

What is translated well: nav labels, feed tabs, "Problems in / Anywhere", card meta (frequency, impact, status, "N people face this"), the main problem page section headings (people, solutions, comments, clans, timeline, survivors, related), the "I face this too" button, Share, Copy link, and every post-form field label, hint and option.

## UX / design issues (with screenshots)

1. **The hero takes the whole first screen on phones.** On a 412px phone the problem page shows only the title, meta and two buttons on screen 1; the description starts on screen 2 (`shots/X6-ph-4_…png`). Home shows only the slogan (`shots/X6-ph-1_.png`), and the profile shows a huge avatar with no content (`shots/X6-ph-14_profile.png`). On a cheap phone that means scrolling before anything useful appears.
2. **Room composer is below the fold on desktop.** The hero is 470px tall, so the message box is off screen even in an empty room (`shots/X6-07-room2.png`).
3. **Too much letter-spaced, upper-case monospace text**: "POSTED BY FATIMA D3Q4T", "ON THE WAY TO VALIDATED", "0 FOLLOWERS · 0 FOLLOWING", room timestamps and Universe counts at ~10 to 11px. This is hard for low-vision and dyslexic readers, and upper-casing breaks names (`shots/X6-ph-9_…png`, `shots/X6-02-universe.png`).
4. **Home hero paragraph sits over the animated network.** Lines run through the text and it loses contrast, worst on phone (`shots/X6-ph-1_.png`).
5. **The phone tab row hides "Validated"**: it shows as "Va" with no scroll hint (`shots/X6-ph-2_trending.png`).
6. **Heading structure**: feed problem titles are H2s at the same level as section headings ("latest problems"), and carousel titles are H3. Profile headings are upper-case ("TREASURY", "FOLLOWERS · 0"). Headings like "I WANT TO" read as shouting on a screen reader.
7. **The marquee text is in the DOM twice** ("POST A PROBLEM … BECOME A SURVIVOR" appears 2 times in the page text). Unless one copy is aria-hidden, a screen reader reads it twice. It also never stops (WCAG 2.2.2) unless reduced motion is on.
8. **Signed-out redirects do not explain themselves.** /notifications and /problems/new go to "come on in. WELCOME BACK", with no "Sign in to see your notifications". "WELCOME BACK" also greets first-time users.
9. **Sign-in card layout**: the H1 "come on in." sits at the bottom left, far from the card (`shots/X6-08-signin.png`).
10. **Dark mode is mostly readable.** Primary orange buttons switch to dark text (good). The light and dark themes share the same black hero, so the hero edge almost disappears in dark mode (`shots/X6-dk-2_trending.png`). The orange "I face this too" button in dark mode uses light text on bright orange, which looks below 4.5:1 (`shots/X6-dk-4_…png`).
11. **Two language switchers on Welcome** (header select plus inline pills) with different labels ("EN" vs "English"). The header one shows "EN" in English but "தமிழ்" in Tamil, so its width jumps.
12. **What works well**: a skip link exists and works (Tab, Enter, Tab lands in main). Every post-form field has a real label, the errors are specific and clear ("Title needs at least 5 characters."), and the selects and radios work by keyboard. Task-board buttons have excellent names. Ctrl+K search works with the keyboard. Empty states are friendly and say what to do next.

## Data consistency checks

- Problem total, at the same moment: Home "PROBLEMS SHARED" 47 = Pulse "Problems" 47 = Universe "47 problems". Match (twice).
- "I face this too": Home 69 = Pulse 69. Match.
- Clans: /clans list 12 = Pulse 12, but Universe says 5 (Home "CLANS ON THE CASE" is also 5). The labels differ, and Universe's plain "clans" label is misleading (X6-7).
- People: Pulse 50 vs Universe 36. Same label problem.
- Earth legend: "In a city 6 + Across a country 4 + Everywhere 28 = 38", the problem total at that time ✓. The earlier home filter "Chennai (3) + Coimbatore (2)" = "In a city 5" ✓.
- Eye-hospital problem: after "I face this too" with a story, the heading went 1 → 2, "People who face it" 1/10 → 2/10 and "Written experiences" 1/3 → 2/3. After Undo it went back to 1 ✓.
- After a Room was opened, the problem status changed from "Open" to "Being solved", and Pulse showed "Accessible Apps Tamil X6 started working on …" ✓.

## Human review

★★★☆☆ (3/5)

I'm an accessibility auditor and my amma reads only Tamil, so I came in hopeful. The look is bold and confident, dark mode is easy on my eyes at night, and I posted a problem with a Tamil title using mostly my keyboard. The skip link and clear error messages show someone cares. The task board's button names are better than most banking apps.

But when I switch to தமிழ், the app only half switches. The menu turns Tamil, then every big heading, the whole Pulse page, Notifications, Settings and even the welcome screen stay English. My amma would give up on the very first screen. On my laptop the Tamil menu pushes the "Post a problem" button off the screen. On my phone the Universe controls sit on top of each other. The WhatsApp share sends a link that cannot be tapped, which hurts the most because sharing is how this app grows. I typed "india" into the city list and got Ghana. Fix the language gaps and the phone layout and this is a 4.5.

## Prioritized design fixes

1. **Finish Tamil and Hindi for the fixed UI text** (P2). Start with the welcome page, page H1s and hero text, Notifications switch labels, Settings, Pulse activity sentences, problem-page timeline and validation card, and the header aria-labels. Add a CI check that fails when a page in `ta` or `hi` renders a known English UI string.
2. **Make the header fit long Tamil labels** (P2). At ≤1440px collapse the nav into a "More" menu or the hamburger when the labels don't fit. Turn "Post a problem" into an icon-plus-label that never leaves the screen, and stop "Ctrl K" from wrapping (white-space: nowrap, or hide it at narrow widths).
3. **Use a full URL in WhatsApp share text** (P2): build `https://<site>/problems/<id>` from the site URL setting.
4. **Re-lay out Universe on phones** (P2). Put the title and counts on their own row above the Network/Earth switch, merge the legend chips into the Look bar or a sheet, keep labels inside the canvas, and leave a safe gap between the Earth legend and "Back to Connectify". Show a loading state instead of a black canvas on slow networks.
5. **Give every page a specific `<title>`**: room chat, tasks and files ("Chat · <problem> · <clan>"), and generic 404s ("Page not found · Connectify").
6. **Add context to repeated action names**: `Star solution by Rahul`, `Report solution by Sister Mary`, matching the task-board pattern.
7. **Form error handling**: on a failed submit, move focus to the first invalid field, set `aria-invalid` and `aria-describedby`, and add one summary at the top in role=alert. Show a role=status message after Undo and after "Save changes".
8. **Sort the location lists by their own name** (in the user's language) and group cities by country (`<optgroup label="India">`). Better still, make it a searchable combobox where typing "Chennai" or "இந்தியா" works. Before posting, show the chosen place in a summary.
9. **Shrink the heroes on phones** to about 40% of the screen height, and on the problem page show the description and the "I face this too" button on screen 1. Move the room composer above the fold, or make it sticky at the bottom.
10. **Use less small-caps monospace**: keep it for decorative labels only. Use sentence case at ≥14px with normal letter-spacing for names, counts and meta. Never upper-case people's names.
11. **Show the selected theme**: give the active Settings Appearance card a ring and a check plus `aria-pressed="true"`, and add a "System" option.
12. **Calm the home hero**: put a solid or blurred panel behind the hero paragraph over the animation. Give the marquee a pause button, and hide its duplicate copy from screen readers.
13. **Clean up the heading outline**: one H1, section H2s, feed items as H3. Use sentence-case headings and do the upper-casing in CSS only (and not on names).
14. **Explain signed-out redirects** ("Sign in to see your notifications"), and show "Welcome back" only to returning users.
15. **Fix the wording**: use "Problems you face" and "You haven't said… yet" on your own profile, and "1 clan" / "clans working on problems" in Universe.

## How we should test better

- **The tool needs an "after action" screenshot**: `do … "screenshot::path"` as a step. Today `screenshot` reopens the page, so focus rings, open menus, error states and toasts can never be captured.
- **Add `focus` to the tool output**: print `document.activeElement` name and role after each `press`. Keyboard testing is guesswork without it; I had to infer focus from where typed letters landed.
- **Add an a11y dump**: landmarks, `aria-invalid`, `aria-describedby`, `aria-pressed`, duplicate accessible names, images without alt text, and an axe-core run per page. Also print horizontal overflow (`scrollWidth > clientWidth`) so phone overflow is caught without screenshots.
- **Flags should be switchable per command**: they currently stick to the persona forever, so each device needs its own account. That inflates people counts and makes cross-account checks harder.
- **Add a translation-coverage test**: render each route in `ta` and `hi` and diff the visible strings against the English render. Any identical non-user string is a gap. This would have caught X6-1 and X6-8 automatically.
- **Next agent**: re-check the Room on phone with a member account; a screen-reader pass (NVDA) on the problem page and post form; colour-contrast measurements on the orange buttons in dark mode and the monospace meta text; and the account menu by keyboard (Escape and focus return).
