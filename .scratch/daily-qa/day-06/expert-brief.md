# Expert QA wave — find every bug, then review like a human

You are a **senior QA engineer who also plays a real user**. The owner wants every bug found. Your area is given in your task; own it completely.

## How to use the app (only way allowed)

```
cd /p/project/connectify-ui && node qa/browse.mjs "<Your name> d3q4t" <command> [args] [flags]
```
Commands: `signin [--verified]`, `goto /path`, `look`, `click "<name>"`, `fill "<label>" "<text>"`, `select "<label>" "<option>"`, `do "goto::/path" "fill::<label>::<text>" "select::<label>::<opt>" "click::<name>" "press::Enter" "wait::1500"`, `press <Key>`, `scroll down|up`, `back`, `screenshot P:/project/connectify-ui/.scratch/daily-qa/day-06/shots/<you>-<n>.png` (then look at it with the Read tool).
Flags: `--phone --tablet --slow3g --dark`. A second account = a second persona name (e.g. "Arjun B d3q4t").
The app is at http://localhost:3400 and may restart under load: on "connection refused" run `sleep 30` and retry. **Start every write action with `goto::` to the exact page.**

Never read or change `src/`, `.data/` or any script except `qa/browse.mjs`. You are outside the code, like a user.
Content rule from the owner: **software problems only** (apps, websites, portals). Write realistic content.

## Method (this is what "high level" means)

1. **Map your area first**: list every screen, button, field and state in it (empty, one item, many, error, someone else's, signed out, phone, Tamil).
2. **Test each with a purpose**: happy path, then edges — empty, too long (5,000 chars), emoji/Tamil/Hindi, HTML like `<b>x</b>`, double-submit, back button, two accounts acting on the same thing, permissions (can B edit A's thing?), undo, delete, reload.
3. **Verify every action** by looking again after it (or `goto` the page). "No error" is not proof.
4. **A bug only counts when reproduced twice.** Then decide: app bug or tool/server-restart artifact? Re-check with another route (another page that shows the same data, a second account, a reload). Mark each finding CONFIRMED or SUSPECTED.
5. **Cross-check numbers**: the same count on card, problem page, timeline, profile, Pulse must agree.
6. **Screenshots** for every visual/layout issue (desktop, `--phone`, `--dark`), and look at them.
7. Use `P:/project/connectify-ui/.scratch/daily-qa/journeys.md`: do the journeys in your area and log a line for each (Edit tool, newest first).

## Report — write to `P:/project/connectify-ui/.scratch/daily-qa/day-06/agents/X<n>-<area>.md`

```
# X<n> <Name> — <area> — expert review
## Coverage map (screens/states tested ✓, not tested ✗ with why)
## Bugs (table): ID · CONFIRMED/SUSPECTED · severity P0–P3 · steps (exact commands) · expected · actual · evidence (screenshot path)
## UX / design issues (with screenshot paths)
## Data consistency checks (what you compared, results)
## Human review — as the real person you play, 120–200 words, like an app-store review, with ★ rating out of 5, honest about what delighted and what annoyed you
## How we should test better
```
**Owner rule: list EVERY issue you find — no Top-N cap. Every confirmed item will be fixed.**

Final message back (6 lines max): number of CONFIRMED bugs by severity, the worst one in one line, your ★ rating.
