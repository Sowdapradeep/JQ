# X7 Sana — UI (visual layer) — expert review

Persona: Sana X7 d3q4t, 32, senior UI/visual designer who tracks a buggy railway-booking app. Second account for focus/hover/Tamil checks: "Sana X7 focus d3q4t"; signed-out checks: "Sana X7 anon d3q4t".
Real content posted: Problem "IRCTC-style railway booking app RailSaathi charges my card twice when Tatkal payment times out at 10:00:59 and the second PNR never appears in My Bookings, refund takes 21 days" (/problems/2649cc66-5cdd-4045-95e9-e1d33b2d97a2), Clan "Rail App Fixers X7", a Room on that problem, one Tamil+English chat message, one long task.

All screenshots are under `P:/project/connectify-ui/.scratch/daily-qa/day-06/shots/` (sweep = `shots/sweep/<mode>-<page>[-full].png`, modes: desktop 1366x860, dark (desktop dark), tablet 768x1024, phone (Pixel 7), phonedark).

Tool change (allowed, `qa/browse.mjs` only): device flags were sticky per persona with no way back, so I added `--desktop --light --fast` to undo them, a `--full` option for `screenshot`, and visual QA steps for `do`: `shot::file`, `full::file`, `hover::name`, `tab::n`, `scrollto::y`, `scrolltext::text`. Without them, no state (error, focus, hover, open menu) could be captured, because `screenshot` reloads the page.

## Coverage map (screens/states tested ✓, not tested ✗ with why)

| Page | desktop | tablet | phone | dark | phone+dark | Extra states |
|---|---|---|---|---|---|---|
| Home `/` | ✓ | ✓ | ✓ | ✓ | ✓ | Tab focus ✓, hover CTA ✓, skip-link ✓, Tamil ✓ |
| Trending | ✓ | ✓ | ✓ | ✓ | – | card hover ✓, account menu ✓, Ctrl K palette ✓ |
| Validated | ✓ | ✓ | ✓ (x2) | ✓ | – | |
| Problem page (own + someone else's) | ✓ | ✓ | ✓ | ✓ | ✓ | long title ✓, focus ✓, Tamil phone ✓ |
| Post form | ✓ | ✓ | ✓ | ✓ | ✓ | empty, validation errors, "Saving…" disabled, focus, Tamil, 120-char cap ✓ |
| Clans list | ✓ | ✓ | ✓ | ✓ | – | Tamil/Hindi clan names ✓ |
| Clan page (own + not member) | ✓ | ✓ | ✓ | ✓ | – | |
| Room chat + tasks | ✓ | ✓ | ✓ | ✓ | ✓ | Tamil message ✓, long task ✓ |
| Treasure Hunt | ✓ | ✓ | ✓ | ✓ | – | |
| Universe network + earth | ✓ | ✓ | ✓ (earth x2) | ✓ | – | |
| Pulse | ✓ | ✓ | ✓ | ✓ | – | |
| Notifications | ✓ | ✓ | ✓ | ✓ | – | empty state ✓, Tamil ✓ |
| Profile | ✓ | ✓ | ✓ | ✓ | – | |
| Settings | ✓ | ✓ | ✓ | ✓ | – | theme switch + reload (J5) ✓ |
| Sign-in (signed out) | ✓ | ✓ | ✓ | ✓ | ✓ | |
| 404 | ✓ | ✓ | ✓ | ✓ | – | |
| Onboarding /welcome | ✓ | – | ✓ | – | – | |

Not tested ✗: loading skeletons (the tool waits for networkidle, so skeletons never show); hover on touch; RTL; 5,000-character description rendering (another area); Hindi UI across all pages (only spot-checked through Hindi clan and tag names).

## Bugs (table)

| ID | Status | Sev | Steps (exact) | Expected | Actual | Evidence |
|---|---|---|---|---|---|---|
| X7-B1 | CONFIRMED (3 pages) | P1 | `do "goto::/" "select::Language::தமிழ்" "goto::/problems/new"` at 1366 px | Header fits; "Post a problem" visible | Tamil nav labels push the header past the viewport: the **Post a problem** button is cut to a bare "+" at the right edge, the theme toggle is half hidden, and the "Ctrl K" key hint wraps onto 2 lines | shots/X7-40-ta-home.png, X7-41-ta-post-full.png, X7-43-ta-notifications-full.png |
| X7-B2 | CONFIRMED (2 runs) | P1 | `--phone`, Tamil, `click::Open navigation` | All nav items readable | The third item "உறுதிசெய்யப்பட்டவை" (Validated) is clipped at the right edge ("…ப்பட்ட"). Items are 40 px with no gap, so 2-line items read as 2 items | shots/X7-46-ta-phone-menu.png, X7-47-ta-phone-menu2.png |
| X7-B3 | CONFIRMED (tablet + phone) | P1 | `goto /universe` at 768 px and on phone | Title, counts and Network/Earth toggle side by side or stacked | The Network/Earth toggle sits **on top of** "PROBLEM UNIVERSE" and the counts line ("46 problems · 64 … ns"). On tablet the "5 clans" text is cut under the toggle | sweep/phone-universe.png, sweep/tablet-universe.png |
| X7-B4 | CONFIRMED (2 runs) | P2 | `--phone goto /universe?view=earth` | Legend readable | The legend pill wraps to 3 lines and runs **under the "Back to Connectify" button**, so "Across a country · 5" is covered | sweep/phone-earth.png, shots/X7-70-phone-earth-2.png |
| X7-B5 | CONFIRMED (2 pages) | P2 | `--phone goto /trending` and `/validated` | All 4 feed tabs visible, or a visible scroll cue | The 4th tab is cut to "Va" with no fade or arrow. On /validated it is the **active** tab that is cut | sweep/phone-trending.png, shots/X7-71-phone-validated-tabs.png |
| X7-B6 | CONFIRMED (light + dark) | P2 | `goto /profile` (desktop) with a problem that has 5 tags | Card footer on one row like on Home | The yellow "open" arrow button drops to its own row, left-aligned under "0 people face this" | sweep/desktop-profile-full.png, crops/dark-profile-card.png |
| X7-B7 | CONFIRMED | P2 | Post form: fill a 160+ character title, then Post | A counter shows the limit; the user is told before it is cut | Title silently capped at 120 chars, **cut mid-word** ("…and the secon"). The cut title is now shown everywhere (H1, cards, Room, Pulse, WhatsApp text). No counter or hint | X7-72-phone-title-maxlen.png, sweep/desktop-problem-full.png |
| X7-B8 | CONFIRMED (light + dark) | P2 | `goto /settings` | The chosen theme is marked as selected | The Appearance cards only preview each theme: in light mode the Dark card is black, in dark mode the Light card is cream. **Nothing shows which one is active** (no ring, check or radio) | sweep/desktop-settings-full.png, shots/X7-61-settings-after-reload.png |
| X7-B9 | CONFIRMED (desktop, tablet, phone) | P2 | Open a Room (Chat or Tasks) | Message box or task form visible without scrolling | The Room hero (long H1 + 2 buttons + tabs) is 520 px on desktop and about 75% of the screen on phone. The **message composer is at y≈1085 on an 860 px desktop**, and the Tasks form starts below the fold on phone | sweep/desktop-room-full.png, sweep/phone-roomtasks.png, sweep/phone-room-full.png |
| X7-B10 | CONFIRMED | P2 | Post form, click Post while saving | Disabled button still readable | The "Saving…" button is white on #e39d84: **2.15:1** | shots/X7-11-post-errors-full.png |
| X7-B11 | CONFIRMED | P3 | Press Tab once on any page | Skip link is a solid, padded chip | "Skip to content" appears at (0,0) with no background, sitting across the page corner and the hero edge | shots/X7-20-home-tab1.png |
| X7-B12 | CONFIRMED (2 runs) | P3 | `--phone goto /clans` | Full placeholder | The placeholder is cut to "Search Clans by name or v" | sweep/phone-clans.png, sweep/tablet-clans.png (fits there) |
| X7-B13 | SUSPECTED | P2 | Problem page → WhatsApp link href | Absolute https URL | The WhatsApp share text contains a relative path `/problems/2649…`, so the shared link will not open | (from page link dump; not area-owned, needs a second check) |
| X7-B14 | SUSPECTED | P3 | `--dark goto /clans` | No runtime issue | The Next.js dev badge showed "1 Issue" (red) on the dark Clans page once | sweep/dark-clans-full.png |
| X7-B15 | SUSPECTED (data) | P3 | Compare /pulse "Clans" with the /universe header | Same number | Pulse said 12 Clans while Universe said "5 clans" at the same time (tablet run); the Clans list showed 10+ | sweep/tablet-pulse.png, sweep/tablet-universe.png |

## UX / design issues — EVERY UI issue, ordered by priority (each will be fixed)

Contrast values were measured from screenshot pixels (darkest glyph pixel against the most common background pixel, so real values are slightly **lower** than shown).

### P1 — fix first

1. **Tamil header overflow (desktop)** — all pages — X7-40-ta-home.png, X7-41-ta-post-full.png. Wrong: nav plus actions do not fit at 1366 px in Tamil; the "Post a problem" CTA is clipped. Change: below 1440 px when `lang != en`, collapse the 6 nav links into the hamburger (same as at 1024 px), or give nav links `font-size:13px; padding:0 10px` and `white-space:nowrap`, and put the links in a `min-width:0; overflow:hidden` flex item so the CTA group (`flex-shrink:0`) never moves. Make the "Ctrl K" kbd `white-space:nowrap`.
2. **Tamil phone menu clipping** — X7-47-ta-phone-menu2.png. Change: menu item `font-size:clamp(24px,7vw,40px)` (Tamil 28px), `line-height:1.2`, `overflow-wrap:anywhere`, `padding-block:10px`, plus a 1px divider `rgba(255,255,255,.08)` between items so 2-line items read as one. Translate the "THEME" label.
3. **Universe header overlap (phone/tablet)** — sweep/phone-universe.png, sweep/tablet-universe.png. Change: below 900 px, stack the header as a column: title + counts (row 1), Network/Earth toggle (row 2, centred), search (row 3, full width), `gap:12px`. Never use absolute centring for the toggle on narrow screens.
4. **Room hero eats the screen** — sweep/desktop-room-full.png, phone-roomtasks.png. Change: on Room pages use a compact header: clamp the H1 to 2 lines (`-webkit-line-clamp:2`) at `font-size:clamp(22px,2.2vw,32px)`, put "Propose a solution" and "Open the Problem" on one row with the Chat/Tasks/Files tabs, and keep the hero padding at 24px top and bottom. Target hero height ≤ 220px desktop and ≤ 260px phone. Make the chat panel `height:calc(100dvh - header - hero)` so the composer is always visible.
5. **Problem-page H1 for long titles** — sweep/desktop-problem-full.png, X7-25-problem-focus.png, X7-45-ta-phone-problem.png. Wrong: a 120-char title renders 6–8 lines at about 60px (desktop) and 44px (phone), pushing "I face this too" to the fold. Change: `font-size: clamp(28px, 1.6vw + 18px, 56px)` and, when title length > 70 chars, step down one size (desktop 40px, phone 28px). `line-height:1.05`, `max-width:24ch` → `max-width:32ch`, `text-wrap:balance`.
6. **Primary button colours are inconsistent** — Home hero (orange "Share your problem"), header (black "Post a problem"), Post form (orange "Post problem"), comment (black "Post comment"), Room (yellow "Propose a solution"), Treasure (gold #fcc94a "Post a Precious Problem"), Home footer CTA (yellow "Share it with the world"), Clan (yellow "Request to join"). Screens: desktop-home-full, desktop-problem-full, desktop-room, desktop-treasure-full, desktop-clan2-full. Change: one primary token, `--btn-primary-bg:#cf4316` with white text (4.7:1), used for the single main action per page. Black `#141414` is secondary-solid, yellow `#ffd60a` is decorative only (badges, icon chips), not buttons. Drop the gold #fcc94a.
7. **"↗" external-link arrow used on internal actions** — "Share your problem ↗", "Post problem ↗", "Back to Discover ↗", "Open the Problem ↗", card arrows. Screens: desktop-home.png, X7-10-post-empty-full.png, desktop-404.png. Change: use "→" (arrow-right) for in-app navigation, no icon on submit buttons, and keep ↗ only for links that leave the site (WhatsApp).
8. **White text on brand purple/orange cards fails contrast** — Home "I want to" + trending carousel, Clans cards. Measured: purple card body #e5deff on #7c5cff **3.36:1**, clan purple description **3.80:1**, Room "GENERAL CHAT" #d8ceff on #7c5cff **2.94:1**, orange card body #f5d9d0 on #cf4316 **3.52:1**, "PEOPLE FACE THIS" on orange **3.20:1**, "WATER" chip on orange **3.43:1**. Screens: crops/desktop-home-0.png, desktop-clans-full.png, desktop-clan-full.png. Change: purple card bg `#7c5cff → #5b3fe0` (white text 6.0:1) or keep the bg and use pure `#ffffff` text at ≥16px weight 500. Orange cards: body text `#ffffff` (4.7:1) instead of tinted pink, and mono labels `#ffffff` at 11px weight 600.
9. **Form field borders are invisible** (WCAG 1.4.11 needs 3:1) — Post form, comment and solution boxes, tasks, settings. Measured input border #d2cdc8 on #f3efeb **1.38:1** (light) and #373834 on #1c1a18 **1.47:1** (dark). Screens: X7-10-post-empty-full.png, sweep/phonedark-post.png. Change: light `border:1.5px solid #9c948b` (3.1:1); dark `border:1.5px solid #6b655e` (3.0:1). Keep the current fill.

### P2

10. **Phone feed tabs clipped** (Trending/Validated) — X7-71-phone-validated-tabs.png. Change: on phone make the tab bar `overflow-x:auto; scroll-snap-type:x` with a 24px right fade mask, and `scrollIntoView` the active tab on load. Or show icon + short label at `font-size:14px; padding:0 12px` so all 4 fit in 358 px.
11. **Earth legend overlaps Back button (phone)** — X7-70-phone-earth-2.png. Change: on phone put the legend in a single horizontal scroll row above the bottom bar (`bottom:72px`), or as a 3-row list at `font-size:13px`, and move Back to the top-left beside the toggle.
12. **Profile problem-card footer wraps** — crops/dark-profile-card.png. Change: card footer `display:flex; flex-wrap:nowrap; gap:8px`; tags container `min-width:0; overflow:hidden` with a "+2" overflow chip after 3 tags; arrow button `flex-shrink:0; margin-left:auto`.
13. **No title character counter; titles cut mid-word** — X7-72-phone-title-maxlen.png. Change: show "87/120" under the field (12px, #6b645c, turns #b5361a at >110), and block submit with a message instead of letting `maxlength` cut silently. On display, truncate at a word boundary with "…" where needed.
14. **Title input uses the display font** (24px heavy) while other inputs use body 16px — X7-11-post-errors.png, X7-72. Change: Title input `font: 600 18px/1.3 var(--font-body)` on desktop and 16px on phone (prevents iOS zoom too).
15. **Settings theme cards have no selected state** — X7-61-settings-after-reload.png, sweep/phone-settings.png. On phone each theme card is also 225 px tall and stacked; make them 2 columns × 96 px there. Change: the selected card gets `outline:2px solid #cf4316; outline-offset:3px`, a check-circle icon in the top-right, and `aria-pressed="true"`. Add a third "System" option.
16. **Hero H1 sizes differ between sibling pages** — trending, clans and post at about 64px vs validated, treasure, pulse, notifications and settings at about 38–40px (desktop). Screens: desktop-trending.png vs desktop-validated-full.png, desktop-treasure-full.png, desktop-settings-full.png, desktop-notifications-full.png. Change: one hero scale, `h1.hero { font-size: clamp(40px, 4.2vw + 8px, 64px); line-height: .95 }` for every list/section hero. Notifications and settings may use a "compact hero" (same font size, 40px less vertical padding).
17. **Disabled/saving button contrast 2.15:1** — X7-11-post-errors-full.png. Change: keep the bg `#cf4316` at `opacity:1`, show a 16px spinner + "Saving…", `cursor:progress`, and `aria-busy`. Do not fade to #e39d84.
18. **Tablet/phone: sidebar content buried under comments** (Clans working on this, Timeline, Related) — sweep/tablet-problem-full.png, phone-problem-full.png. Change: below 1024 px, render "Clans working on this" (with "Open the Room") and the validation progress right after the description, and Timeline/Related after comments.
19. **Clan/Profile avatar stacks as a 112–120 px circle on tablet/phone, making the hero ~700 px tall** — sweep/tablet-clan.png, phone-clan.png, tablet-profile-full.png, phone-profile.png. Change: below 900 px, avatar 56px inline left of the H1 (`display:flex; gap:16px; align-items:center`), and "Change picture" as a 32px icon button on the avatar.
20. **Room Tasks board on tablet** — tall empty coloured columns; the task card wraps 8 lines; Edit/Delete wrap to 2 rows — sweep/tablet-roomtasks-full.png. Change: below 1024 px use one column per row (stacked) or a horizontal scroll with `min-width:300px` columns; empty column `min-height:120px` with "No tasks" in #6b645c; task title `font: 600 16px/1.35 body` (not display 17px heavy); actions as 32px icon buttons in one row.
21. **Room task count badges** — Doing "0" in solid orange and Done "0" in solid green shout louder than To Do "1" in white — desktop-roomtasks.png. Change: neutral badge (#e9e3db bg, #3d3833 text) when the count is 0; colour only when > 0.
22. **Home hero subtitle over the animated network** — lines cross the text; the subtitle is grey on a busy bg — sweep/phone-home.png, desktop-home.png. Change: add a radial scrim behind the text block `radial-gradient(closest-side, rgba(8,8,16,.75), transparent)`, subtitle colour `#e9e4dc`, and on phone reduce node density 50%. The ghost "Explore the universe" border goes `rgba(255,255,255,.18)` → `.45`.
23. **Clans "Rooms" members-only notice looks like an error** (salmon box, red-orange heading) on a clan you're not in — desktop-clan2-full.png; on your own clan, Rooms is a normal section. Change: use the neutral info style `bg:#f3efeb; border:1px dashed #c9c1b7; heading #141414`, and a lock icon.
24. **Room cards unequal height** ("General" 160px vs problem room 222px) — desktop-clan-full.png. Change: grid `align-items:stretch`; clamp the room title to 3 lines.
25. **Treasure card title max-width too narrow** ("Map every broken hand / pump in Madurai" breaks early; on phone the title uses about 60% of the width) — desktop-treasure-full.png, phone-treasure.png. Change: remove the `max-width` on the card title (or set `max-width:none`); keep 24px/1.15 desktop, 22px phone.
26. **Treasure H1 word spacing** — "paid  work," shows a double-width gap — desktop-treasure-full.png. Change: remove the extra space/`&nbsp;` between the words, or the margin on the inline span.
27. **"Validated" chip contrast and size** — #0f7352 on #dcf3e8 is 5.0:1 but 12px, next to a 14px pill — desktop-validated-full.png. OK for contrast; change to 13px weight 600 with height 28px to match the "N people face this" pill (now 32px vs 22px).
28. **Status chips mix meanings** — a card shows "Open" (outline) and "✓ Validated" (mint) at once; "Being solved" is blue on lavender — desktop-validated-full.png. Change: one status chip per card, chosen by priority Solved > Being solved > Validated > Open, with tokens: Open `#3d3833 on #efeae3`, Validated `#0f7352 on #dcf3e8`, Being solved `#3355d1 on #e2e8fb`, Solved `#ffffff on #0f7352`.
29. **Tag chips borderline** — #6b645c on #e9e3db is 4.57:1 at 12px mono — crops/desktop-home-2.png. Change: text `#5a534c` (5.9:1).
30. **Phone Clans search placeholder clipped** — sweep/phone-clans.png. Change: placeholder "Search Clans" on < 480px; button becomes a 44px icon button.
31. **Skip link unstyled** — X7-20-home-tab1.png. Change: `.skip:focus{position:fixed;top:12px;left:12px;z-index:100;padding:10px 16px;background:#141414;color:#fff;border-radius:999px;outline:2px solid #cf4316;outline-offset:2px}`.
32. **Universe bottom bar crowding** — the "Look" switcher overlaps the legend chips and the zoom group on phone ("ok", the fullscreen icon cut) — sweep/phone-universe.png, tablet-universe.png. Change: on phone move the legend into a "Legend" sheet button; the Look switcher becomes a horizontal scroll row `bottom:16px; left:16px; right:72px`.
33. **Hidden/greyed legend chip "People 33" reads as disabled** with very low contrast — desktop-universe.png. Change: an off-state chip gets text `#a49c94` (≥4.5:1 on #141019) and a strikethrough dot, not 40% opacity.
34. **Earth view lacks the title, counts and search that Network has** — desktop-earth.png vs desktop-universe.png. Change: keep the same top bar (title + counts + search) in both views; only the canvas changes.
35. **Earth: second orange city dot (near Chennai) has no label** — desktop-earth.png. Change: label every city dot, or cluster labels "Chennai +1".
36. **Gutter mismatch on tablet** — hero content at 44 px, page content at 22–24 px — sweep/tablet-clans.png, tablet-validated.png, tablet-clan.png. Change: one `--gutter: clamp(16px, 4vw, 44px)` used by the hero inner and the main container.
37. **Phone "Problems in" filter is not full width** (ends at 85%) — sweep/phone-trending.png. Change: `width:100%` on < 640px.
38. **Trending rank numerals collide with meta on tablet** ("02" touches the avatar) and meta wraps to 2 lines — sweep/tablet-trending.png, X7-53-card-hover.png. Change: numeral column `width:88px; flex-shrink:0; font-size:64px`; below 900px move the numeral to the top-left as a 28px label.
39. **Card hover bottom bar is square under rounded corners** — X7-53-card-hover.png. Change: put the bar inside the card (`overflow:hidden` on the card) or use `box-shadow: inset 0 -4px 0 #cf4316`.
40. **Pulse activity rows underline the whole sentence** — heavy and noisy — desktop-pulse-full.png. Change: underline only the problem title on hover; actor name weight 600; verb regular #6b645c; row height 56px with a 20px icon.
41. **Profile "Problems they face 0" on your own profile** — wrong voice; same layout as the public profile — desktop-profile-full.png. Change: "Problems you face" when viewing self.
42. **Profile/Clan treasury card duplicated** with zeros everywhere for new users — desktop-profile-full.png. Change: hide the Treasury card when all values are 0, and show one line "No Survivor wins yet".
43. **"0 people face this", "0 solutions", "0 comments" as 36px display headings** on the problem page — the empty zeros are the loudest thing below the hero — desktop-problem-full.png. Change: section headings at 24px display ("People who face this", "Solutions", "Comments") with the count as a neutral 14px badge after the heading.
44. **"You posted this problem…" pill looks like a disabled input** — desktop-problem-full.png. Change: render as plain helper text 14px #6b645c with an info icon, no filled pill.
45. **Native "Choose Files" control** is unstyled and differs between light (black) and dark (cream) — desktop-problem-full.png, dark-problem-full.png. Change: hide the native input and use a secondary button "Add files" (36px, outline) with a file list below.
46. **"Who experiences it" card** — salmon heading text #b5361a on #fde4da is 4.9:1 but 18px heavy display reads as an error colour — desktop-problem-full.png. Change: text `#141414`, keep the salmon bg; the mono label `#8a2b14`.
47. **Yellow "What people do today" card stays bright yellow in dark mode** — the only light block on a dark page — dark-problem-full.png. Change: dark-mode variant `bg:#3a3205; text:#ffe066`.
48. **Section heading casing/fonts mixed on Home** — "I WANT TO" and "PROBLEMS DESERVE MORE THAN A POST." use a condensed uppercase face; everything else uses the lowercase rounded display face. "POST." is orphaned on its own line — crops/desktop-home-0.png, crops/desktop-home-1.png. Change: use the display face in sentence case for all section H2s at `clamp(36px,4vw,56px)`, and add `text-wrap:balance` to stop orphans.
49. **Home "How it works" step 04 copy is stale** ("Coming next: propose solutions…" though solutions exist) — crops/desktop-home-1.png. Change the copy to "Propose a fix; people who face it star the ones that work."
50. **Footer shows a placeholder** "CONNECTIFY (WORKING NAME) · JACKQURAL" on every page — desktop-*-full.png. Change: "© 2026 Connectify" or remove it.
51. **Three different language switchers** — header "EN" select, footer pills, onboarding pills — desktop-home-full.png, X7-01-onboarding.png. Change: one component (pill segmented control) everywhere; the header keeps a compact version of the same component.
52. **Header "Post a problem" shown on the Post page itself** — X7-10, tablet-post.png. Change: on /problems/new show it in its active state (`aria-current="page"`, outline style) or hide it.
53. **Phone Post form: the tips card comes after the form** — phone-post-full.png. Change: on phone move "a post that gets help" above the form, collapsed into a 1-line "Tips (3)" disclosure.
54. **Sign-in page desktop: hero text sits at the bottom-left while the card is top-right**, leaving a big empty top-left — desktop-signin.png. Change: `align-items:center` on the hero grid so the text and card centre vertically.
55. **Skill chips (solid orange/purple) vs tag chips (grey mono) vs onboarding chips (outline)** — 3 chip styles for similar things — desktop-profile-full.png, crops/desktop-home-2.png, X7-01-onboarding.png. Change: one chip component with variants (neutral, selected = `#141414` bg + white). Skills and interests use neutral with a small coloured dot.
56. **Mono 10–11px uppercase labels** ("TREASURY", "OWNER", "COMPLETED", timeline dates, "1 PERSON") are often under 11px and grey — desktop-clan-full.png, desktop-treasure-full.png. Change: minimum 11px, letter-spacing .08em, colour ≥4.5:1 (#5a534c light, #a49c94 dark).
57. **"OWNER" badge 9px** in the members list — desktop-clan-full.png. Change: 11px, height 20px, padding 0 8px.
58. **Clan list cards: content baseline jumps** (cards without a description put the title lower — the "पोर्टल सुधार टोली" and "Portal Fixers" cards) — desktop-clans-full.png. Change: fix the title block to the top (`justify-content:flex-start`), with the arrow pinned to the bottom.
59. **Clan list cards: a yellow avatar on a yellow card disappears** ("G", "R") — desktop-clans-full.png. Change: on yellow cards use avatar bg `#141414` with yellow text.
60. **Clan card name truncated without ellipsis** ("Portal Fixers Portal Fixers Portal Fixer") — desktop-clans-full.png. Change: `-webkit-line-clamp:3` with "…", plus a `title` attribute.
61. **Tamil display text line-height too tight** in clan card titles ("இ-சேவை திருத்துநர் குழு": vowel signs touch) — desktop-clans-full.png. Change: `:lang(ta) h2,h3 {line-height:1.3}`, and a Tamil webfont (Noto Sans Tamil 600/700) so the weight matches the Latin display face.
62. **Hindi in mixed text uses a fallback with a larger x-height** — clan2 description — desktop-clan2-full.png. Change: add Noto Sans Devanagari to the body font stack with `size-adjust:92%`.
63. **Home trending carousel: the 4th card is cut at the viewport edge** with no fade or arrows — crops/desktop-home-0.png. Change: add a right edge fade (64px) and prev/next 40px buttons on desktop.
64. **Account menu**: OK visually; the name row is not distinguished from actions — X7-50-account-menu.png. Change: name 14px weight 600 plus email/role 12px #6b645c, with a divider.
65. **Ctrl K palette shows only "Search for …" while typing a word that appears in a problem title** ("railsaathi") — X7-52-jump-results.png. Change: show live matches (top 5 problems) under the input; if none, say "No quick matches — press Enter to search".
66. **Onboarding hero gradient band** — a hard darker band at the bottom-left of the purple hero — X7-01-onboarding.png. Change: smooth the gradient stops (add a mid stop at 60% `#5b3fe0`).
67. **Page `<title>` generic on Room and 404** ("Connectify — Real problems. Solved together.") — browser tab shows nothing useful. Change: Room → "<problem short title> · Room · Connectify"; 404 → "Page not found · Connectify".
68. **Notification toggles all "on" with no off-state preview**; labels wrap to 2 lines in a narrow column — desktop-notifications-full.png. Change: column width 380px and label 14px; off state track `#c9c1b7` with knob `#fff` (check it is ≥3:1 vs the card).
69. **Problem page "Report" link 12px grey inside the description card** — X7-26-problem-other-mid.png. Fine to keep subtle but make it ≥13px and #5a534c, aligned with the card's bottom padding (24px).
70. **"Clans working on this" item text wraps "this" to its own line** — desktop-problem-full.png. Change: "Rail App Fixers X7 · working on it" on one line, 14px, or drop "is working on this".
71. **Header avatar "S"**: pale pink circle with orange letter is low-emphasis and differs from the yellow avatars used everywhere else — desktop-home.png, desktop-clan-full.png. Change: use the same avatar component (yellow `#ffd60a` bg, #141414 letter) in the header.

### Dark-mode parity summary
Good overall (header, cards, hero, footer all switch). Issues: invisible input borders (#9), yellow card (#47), file input (#45), near-black "Chennai Ward Voice" clan card on a near-black page with a 1.1:1 edge (add `border:1px solid #2e2a27`) — dark-clans-full.png (**#72**).

## Data consistency checks (what you compared, results)

| Compared | Result |
|---|---|
| My problem: "0 people face this" on Home card, problem page, Clan page card, Profile card | ✓ all 0 |
| Validation progress "0/10, 0/3" problem page vs settings "community rules" 10 / 3 | ✓ match |
| Validated page count (3 cards) vs Pulse "Validated 3" | ✓ |
| Earth legend 6+4+27 = 37 vs Universe "37 problems" (same minute) | ✓ |
| Pulse "Clans 12" vs Universe header "5 clans" vs Clans list (10 cards) | ✗ SUSPECTED mismatch (X7-B15); Universe may count only Clans linked to problems. If so, label it "5 clans working on problems" |
| Clan "1 PERSON" on Clans list vs clan page vs Members list | ✓ |
| Problem title on card / H1 / Room / Pulse / tab title | ✓ consistent, but all cut at 120 chars mid-word (X7-B7) |
| Timeline "posted 10:13 am" vs card "Xm ago" vs Room chat time | ✓ |

## Human review — as Sana (★★★☆☆, 3/5)

I fix booking flows for a living, so I notice everything. Connectify is loud and confident. The cream paper, the chunky display type and the italic serif accents ("what's bugging *you?*") feel like a real brand, not a template, and dark mode is properly done. Posting my RailSaathi double-charge problem was easy, and seeing it on a globe made me smile. Then the cracks show. My title was silently chopped to "…and the secon", and now that typo is my headline everywhere, in a 7-line, 60px H1. In Tamil the header shoves the Post button off the screen, and the phone menu clips a word. On my phone the Universe toggle sits on top of its own title. In a Room, I have to scroll past a huge hero just to type a message. Buttons change colour from page to page (orange, black, yellow, gold), and the white text on purple cards is hard to read in daylight. It's a beautiful first draft that needs one disciplined design-system pass.

## How we should test better

- **The tool can now capture states** (`shot::`, `full::`, `hover::`, `tab::`, `scrollto::`, `scrolltext::` inside `do`; `--desktop --light --fast` undo sticky flags). Before this, every `--phone` call permanently turned a persona into a phone, and `screenshot` reloaded the page, so error, focus and menu states were impossible to capture. Next agents should use these steps.
- `full::` (fullPage) screenshots can show artefacts on very long pages (the phone home page repeated 3×, and in dark mode a false background seam at y≈860). Always confirm a full-page finding with a `scrollto::` + `shot::` viewport capture.
- Loading skeletons are never seen because `open()` waits for networkidle. Add a `goto-fast::` step that screenshots at `domcontentloaded`.
- Add a `--width=NNN` flag (e.g. 1024, 1280, 1440) — the Tamil header overflow likely starts around 1440 px and should be found per breakpoint.
- Run Tamil and Hindi across all 16 pages at desktop + phone; many headings are still English (partial i18n), which hides overflow bugs that will appear once they are translated.
- Contrast: the pixel sampler I used (`scratchpad/contrast.py`) is crude. Add an axe-core pass inside `browse.mjs` (`look --a11y`) to list exact contrast failures per page.
- Hide the Next.js dev badge ("N" / "Compiling…") during screenshots (`nextjs-portal{display:none}`): it covers bottom-left controls in many shots.
