# U24 Karthik — Day 5
Score: 7 — The mobilise loop (help problems, make a Clan, open a Room, propose a petition) worked end to end on a phone, but finding near-Validated problems and typing in Room chat were painful.

## What I did (in order, with the problem titles and the time if you saw it)
1. Signed in on phone. The first screen showed a dev overlay of console errors about `problems/[id]/solutions.tsx` ("use client" must be first). After waiting 30s the app worked normally.
2. Looked at /validated (15 problems) and the home feed. Home "latest" shows only 5 problems, all at 0/10.
3. Hunted for problems close to Validated. There is no "almost validated" list, so I opened problem pages one by one and read the "On the way to Validated" meter. Found: "Rural students can't attend online classes" 3/10 and 1/3; "Auto drivers refuse short trips" 6/10 and 2/3; "Women don't feel safe on the last train" 5/10 and 3/3.
4. Helped "Auto drivers refuse short trips": pressed "I face this too" with a Chennai story (autos near Ashok Pillar refusing a 1.5 km trip with an elderly aunty). Meter went to 7/10 and 3/3.
5. Helped "Women don't feel safe on the last train": pressed "I face this too" with a story about women volunteers on the Beach to Tambaram last train. Meter went to 6/10 and 4/3 (stories met, people not yet).
6. Checked /clans. I had no Clan, so I created "Chennai Ward Voice d3q4t" (/clans/chennai-ward-voice-d3q4t). A General chat room is auto-created.
7. Opened the validated problem "Night buses skip our stop after 9pm" (14/10, 5/3). The problem page has "Work on this in your Clan > Open a Room". I clicked it and a Room opened (/clans/chennai-ward-voice-d3q4t/rooms/fca4317a-add6-4b1b-b84c-74b92402c1ff). The Clan now shows as working on the problem.
8. In the Room's Tasks tab, added the task "Collect 20 signatures at the bus stop". This worked.
9. Tried to post a chat message in the Room. It failed (see Bugs).
10. Proposed a fix on "Night buses skip our stop after 9pm" for my Clan: petition to the MTC depot manager for 3 night stops on route 29C, a change.org link, and a ward committee meeting on 12 Dec 2026, 6pm. It posted (now 3 solutions). The link shows only as "www.change.org".
11. Checked /notifications: 7 unread, mostly about other people's fixes and stars on my earlier pothole solution. Nothing about my new Clan, Room, or the two "I face this too" actions, which is expected since they are my own.

## Problems I posted (exact title + link path)
None new. Joined and acted on:
- /problems/75ce66a3-e501-46ad-9ff8-e69b013272f8 (Auto drivers refuse short trips)
- /problems/3108fc5b-34bc-4a1a-998a-f42a0cc5e8fa (Women don't feel safe on the last train)
- /problems/0ae6e746-c14e-4d0d-b6a9-fe50a307fee7 (Night buses skip our stop after 9pm: Room + petition fix)
Clan: /clans/chennai-ward-voice-d3q4t

## Bugs (each: steps, what happened, what I expected, severity P0-P3)
- Room chat cannot be typed into (P2): In the Room, `fill "Message" ...` and `do "fill::Message::..."` both fail with "Element is not an input/textarea/contenteditable". Expected to type and send. The field is listed as `Message [textarea]`, so it may be a label or ARIA problem, or a QA-tool limit. Tried 3 times, moved on.
- Dev-error overlay on first load (P1 if it reaches users): `solutions.tsx` has "use client" placed after other code, and the page printed many server-component errors. It cleared after about 30s (a restart).
- Share button gives no feedback (P3): clicking "Share" on a problem shows no link, toast or sheet in the text output. For mobilising I need to copy a link to WhatsApp.
- External link is shown only as a domain (P3): the change.org link shows as "www.change.org", so people cannot see which petition it is.
- "I face this too" story field keeps the text after saving (P3): the textarea stays filled and "Save experience" stays visible next to "Undo", so it is unclear whether the story was saved. It did appear in the story list.
- Page stuck on "goto" timeouts once (P3): one `click` on a long problem title hit a 20s goto timeout and landed back on the home page.

## Hard to use / confusing (UI criticism welcome)
- There is no way to find problems close to Validated. Latest/Trending only show problems with many people, or brand new ones at 0/10. I had to open problems one by one to read the meter. I need a filter such as "Almost validated, 6+ of 10" or a per-city list.
- The Validated rule is 10 people and 3 stories, but a problem can show "4 / 3" stories and "6 / 10" people and still not be Validated. Fine, but a "needs 4 more people" line would help.
- Room is only reachable from the problem page ("Open a Room") and only the Owner can do it. A button inside my Clan page ("Open Room for a validated problem") would be easier.
- Clan page says "No Members yet besides the Owner". There is no way to invite someone, such as a share-link to join. I only found "People ask to join".
- Notifications offer no group message when my Clan acts.

## Speed (pages that felt slow)
- First load after sign-in was broken for about 30s (dev restart).
- Problem pages took 3 to 6 seconds on the phone profile; "Open a Room" and "Create Clan" were fine.
- The dev server was shared with about 25 other agents, so everything was slower than normal.

## Feature ideas (max 3) and which other ideas you'd vote for
1. "Almost Validated" list or filter with the missing counts, sorted by closest.
2. A real petition object on a solution: signature counter, deadline and meeting date, with a "Remind me" for the ward meeting date.
3. Invite link for a Clan so I can bring volunteers from WhatsApp in one tap.
I would vote for: WhatsApp share with a preview card, and a city filter on /validated.

## What slows mobilisation
- No "near validated" discovery.
- No Clan invite link, so recruiting needs the join-request loop.
- Room chat could not be typed into.
- The share action gave no visible link.
