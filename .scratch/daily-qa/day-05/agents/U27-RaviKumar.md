# U27 Ravi Kumar — Day 5
Score: 5 — Posting and "I face this too" worked in Hindi, but most screens stay English and the Hindi switch only shows up one page late.

## What I did (in order)
1. Signed in on phone mode. Home was English. Clicked "हिन्दी" in the footer. The page did not change straight away.
2. /settings: no language choice there, and the page was still English on the first load.
3. /problems/new: the form was now Hindi, but the side panel ("a post that gets help", "Name it plainly" ...), heading and subtitle were English.
4. Posted "साइट पर पीने का पानी नहीं है" (10:21 pm). The success banner was Hindi and the "Next: share it..." text was English.
5. Opened "Hospital queues start at 5am" and wrote my story (hospital queue and Tamil-only doctors) with "I face this too". The proposed fix with the college NSS token slips would help me, so I starred it.
6. "Corporation water only at 4am": I had already faced and starred it, so nothing new.
7. "Ration card update takes six months" (via /tags/ration): "I face this too" with my One Nation One Ration Card story. Count went to 7.
8. Searched Clans for "worker": none. Created Clan "Mazdoor Saathi d3q4t" (/clans/mazdoor-saathi-d3q4t). I did not join one because none helps workers.
9. Looked at /notifications, /treasure-hunt, /validated and /clans.

## Problems I posted
- साइट पर पीने का पानी नहीं है: /problems/24d3d019-5ed7-42e0-8f25-fa6a85efbfe2
- मजदूरी समय पर नहीं मिलती (posted earlier today, same account): /problems/c719f294-4475-4147-99ad-aa8cd128b422

## Where English still appears after switching to Hindi
- Home page (/): everything on the first load, including hero, "I want to", the problem cards and "How it works". It stayed English even after clicking हिन्दी.
- /settings: all English (Appearance, Your profile, community rules). There is no language option on it.
- /problems/new: H1 "what's bugging you?", subtitle, and the whole right-hand help panel (3 tips).
- Problem page (/problems/<id>), after switching:
  - Section headings: "Screenshots, documents and links", "N solutions", "N comments", "Clans working on this", "Timeline", "Survivors", "Related problems".
  - "ON THE WAY TO VALIDATED", "People who face it 0/10", "Written experiences", "WHO EXPERIENCES IT", "WHAT PEOPLE DO ABOUT IT TODAY", "Nothing yet."
  - Solution cards: "SURVIVOR", "Star", "Report", "Solved when: ...". Also "Propose a solution", "Add a comment", "Post comment", "No Clan has picked this up yet", the timeline text, and the dates ("29 Nov 2026").
  - Action buttons: "Report this problem" and "Save experience".
- /trending: H1 and subtitle are English. Tabs and the location filter are Hindi.
- /clans, /clans/new and the Clan page: fully English, even though the page title shows [language: hi]. Includes "find your clan.", "Request to join", "You own this Clan.", "Rooms", "TREASURY" and "Members".
- /notifications: fully English ("what's new.", "Tell me when", and every notification sentence).
- /treasure-hunt: fully English (header and the job texts).
- /validated: H1 "proven real." is English.
- Page titles are English ("... · Connectify"). Some top buttons ("Open navigation", "Jump to…", "Account menu", "Notifications, 5 unread") are English.
- Screen headlines are English everywhere (lowercase brand headings such as "trending right now.").
- Problem content written by others stays English, as expected. There is no translation option.

## Bugs
1. Language applies one page-load late (P1). Steps: click हिन्दी, then open any page. The first view is English. Reloading or visiting a second page shows some Hindi. The same page can read as English on one look and Hindi on the next. Expected: Hindi straight away and stable. A tester could not find form fields by the Hindi label on the first load.
2. Language switch gives no visible change on the home page (P1). Clicking हिन्दी left / in English, with no confirmation.
3. Stale banner (P3). After "I face this too", the banner "You face this too." / "आपको भी यह समस्या है।" was still there on later loads of the same problem. Expected: it should show once.
4. Possible double count (P2, unconfirmed). On the hospital problem I pressed "I face this too" twice, because the first click looked unregistered. The count went 13 → 14, and a later look said 15. I could not confirm that this was only my two clicks. Expected: one person counts once.
5. /trending card click (P2). `click "Ration card update takes six months"` did nothing and stayed on /trending. Cards were also missing from the link list, so I had to find the problem through a tag page.
6. Home page link list does not show the Hindi problem (P3). Some cards (for example "Ration card update") are missing from the link list, so they are hard to reach.
7. A goto to a problem page timed out once (20 s) and then loaded. The dev server was also down for about 1 minute during my session (connection refused).

## Hard to use / confusing
- The language buttons "English / தமிழ் / हिन्दी" sit in the footer, which on a phone is far down. A worker who reads little English cannot find the Hindi switch. It needs a visible globe/"भाषा" button at the top, or a language choice on first sign-in.
- The pages with the core actions (problem page, Clans, notifications) are English-only. The English strings "I face this too" and "Star" are not understood by a Hindi-first user.
- Dates are in "29 Nov 2026" form, not Hindi.
- No Clan exists for workers or migrants. A search for "worker" finds nothing. I had to create my own.
- Posting needs 7 fields. Title and description are enough for a simple post, so the others should be optional or clearly marked.
- Typing Hinglish works, but there is no Hindi keyboard or voice input hint.

## Speed
- First load after the dev server came back was slow (one goto timeout of 20 s on a problem page). Everything else was fine on phone mode.

## Feature ideas (max 3) and which other ideas I'd vote for
1. A language choice at first sign-in, and a "भाषा" icon at the top of every page.
2. Voice-to-text for posting, and a translated copy of other people's problems in Hindi. This lets Bihar workers read Tamil Nadu problems.
3. Topic Clans pre-created for migrant workers: wages, ration card, hospital language help. Also a "labour contractor wage delay" template problem.
Vote for: Kavya's NSS hospital token slips idea (many workers would use it) and SMS alerts for water timing.
