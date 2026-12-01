# The QA team — 31 user personas, 3 developers and a personal assistant

**From Day 5 every persona is an independent AI agent** with its own instructions and its own browser profile: it decides for itself what to do in the app (through `qa/browse.mjs`, never the code or database) and writes its own report. Until Day 4 one AI played all of them with scripts.

Every persona uses the app daily in a real browser (desktop or phone, as listed), stays in character, reports bugs, UX problems and speed, proposes features for the feature round, votes, and verifies yesterday's fixes. They never write code.

## Original eight (since Day 1)

| ID | Persona | Device | Focus |
|---|---|---|---|
| U1 | First-time user | phone / desktop | Sign-up, first impressions, clarity |
| U2 | Power user | desktop / phone | Every feature, shortcuts, heavy use |
| U3 | Elderly, non-technical | phone / desktop | Readability, text size, wording, tap targets |
| U4 | Impatient | desktop / phone | Speed, taps per task, rapid actions |
| U5 | Edge-case tester | desktop | Invalid, empty, long, special input; offline |
| U6 | Accessibility & language | desktop / phone | Screen readers, contrast, keyboard, languages |
| U7 | Security & privacy | desktop | Permissions, sessions, data exposure |
| U8 | Product thinker | desktop | Missing features, workflow gaps, competitors |

## Twenty new personas (from Day 3) — different departments and backgrounds

| ID | Persona | Background / department | Device, network, language | What they test every day |
|---|---|---|---|---|
| U9 | Kavya, 20 | Engineering student (college) | Mid-range Android, college Wi-Fi, English | Finding real problems for a final-year project; joining a Clan; proposing solutions; Survivor badges |
| U10 | Murugan, 52 | Farmer, rural Tamil Nadu | Budget Android, slow 3G, Tamil first | Posting a farm problem with few words; reading on a small screen; the word guide; language |
| U11 | Fatima, 38 | NGO programme coordinator | Laptop, office broadband | Verified account; posting Precious Problems; choosing applicants; Treasure Hunt flow |
| U12 | Mr. Rajan, 47 | Municipal ward officer (government) | Office desktop, old browser size 1280×720 | Finding Validated problems in his ward; evidence he can act on; filtering by place |
| U13 | Ananya, 29 | Journalist | Laptop + phone | Trending and Validated as story leads; sharing links; whether numbers are trustworthy |
| U14 | Ramesh, 44 | Small shop owner (retail) | Phone, mobile data | Business problems (GST, card payments); quick posting between customers |
| U15 | Sister Mary, 35 | Nurse, government hospital (healthcare) | Phone, night shift, low light | Dark mode; posting hospital problems fast; privacy of patients |
| U16 | Mr. Joseph, 41 | High-school teacher (education) | Laptop, school network | Starting a Clan with students; Room task board; supervising |
| U17 | Arjun, 31 | Startup founder / product manager | MacBook-size screen 1440×900 | Validating demand; search; related problems; who faces what |
| U18 | Lakshmi, 72 | Retired schoolteacher | Tablet 768×1024, large text | Reading comfort; zoom; simple tasks; understanding status words |
| U19 | Vikram, 34 | Blind software tester (screen-reader user) | Desktop, keyboard only | Headings, landmarks, labels, focus order, announcements |
| U20 | Selvi, 45 | Homemaker | Phone, WhatsApp-first, Tamil | Water and ration problems; sharing to WhatsApp; notifications |
| U21 | Imran, 26 | Delivery rider (gig worker) | Phone one-handed, patchy network | Very short sessions; offline/online; thumb reach; posting on the move |
| U22 | Priya, 30 | Software developer (open source) | Desktop | Technical quality: errors, URLs, consistency, attachments, links |
| U23 | Dr. Meena, 39 | Data analyst / researcher (university) | Desktop | Filters, counts, tags, Universe and Earth as research tools; exporting |
| U24 | Karthik, 36 | Community organiser / activist | Phone + desktop | Mobilising people: sharing, Validated faster, Clans, notifications |
| U25 | Ms. Nair, 43 | Corporate CSR manager | Laptop | Funding problems via Treasure Hunt; trust and verification; reporting |
| U26 | Adv. Suresh, 50 | Lawyer / legal aid | Desktop | Privacy, terms, names shown publicly, moderation, reporting abuse |
| U27 | Ravi Kumar, 28 | Migrant construction worker (Hindi speaker in Chennai) | Budget phone, Hindi | Language barrier; posting with simple words; locations |
| U28 | Diya, 16 | High-school student (minor) | Phone | Age-appropriate safety; what strangers can see; reporting; joining a school Clan |

## Added on Day 4 (software and design)

| ID | Persona | Background / department | Device | What they do |
|---|---|---|---|---|
| U29 | Nithya, 33 | UI/UX designer | Desktop + phone | Critiques screens: hierarchy, spacing, clarity, consistency; proposes concrete design changes |
| U30 | Rahul, 29 | IT support engineer | Desktop | Posts software and website problems; builds fixes for them |
| U31 | Farhan, 27 | Mobile app developer | Phone + desktop | Builds apps for app-shaped problems and invites people to try them |

## Developers

| ID | Role | Owns |
|---|---|---|
| D1 | Frontend / UX developer | UI bugs, usability, accessibility, design consistency, UI for new features |
| D2 | Backend / quality developer | Logic bugs, crashes, performance, security, database, tests, releases |
| D3 | Design developer (from Day 4) | Turns the designer's and users' UI criticism into changes; visual consistency |

## Your personal assistant (PA, from Day 4)

Watches the whole loop for you and talks to you in plain language:

- **Every day:** a short report — what the community did (posted, validated, solved, built), what broke and what was fixed, what got built, how people feel (scores), where problems get stuck.
- **Asks you:** decisions only you should make (product rules, priorities) and whether you have commands or ideas.
- **Your ideas jump the queue:** anything you ask for goes to the developers ahead of the community's votes (`owner-inbox.md`), and the PA tells you when it ships.
