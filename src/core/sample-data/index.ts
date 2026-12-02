import { and, eq, inArray, like } from "drizzle-orm";
import { schema, type Db } from "../db";
import type { EmbeddingProvider } from "../embeddings";
import { contribute } from "../contributions";
import { recordActivity } from "../trending";
import { createProblem } from "../problems";
import { checkLocation } from "../places";
import { proposeSolution, starSolution } from "../solutions";
import { embedMissing } from "../similarity";
import { ensureUser } from "../users";
import { SAMPLE_CITIES, SAMPLE_LOCATIONS, SAMPLE_PEOPLE, SAMPLE_PROBLEMS } from "./problems";

/**
 * Sample data for private testing and launch: realistic Problems by sample people, some of them
 * faced by others (a few enough to be Validated), all embedded so related Problems work.
 *
 * Every sample person has an auth id starting with `sample|`; removing them removes everything
 * they made (Problems, Contributions, …) through the database's cascades.
 */
export const SAMPLE_AUTH_PREFIX = "sample|";

const FIXES = [
  "We collected 120 signatures and met the ward officer with photos. The issue was fixed within two weeks; the letter template is linked.",
  "A WhatsApp group of affected families now shares updates every morning, so nobody waits without news. Steps to set it up are below.",
  "We found the right helpline number and a reference format that gets a reply in 48 hours. It worked three times in a row.",
];

const STORIES = [
  "Same here. It happened to me twice this month.",
  "We face exactly this in our area too, nobody fixes it.",
  "This costs my family time and money every week.",
  "I complained last year and nothing changed.",
];

/** Deterministic "random" in [0, 1) from a number, so every run makes the same choices. */
const rand = (n: number) => {
  const x = Math.sin(n * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};

export type SampleLoadResult = { people: number; problemsCreated: number; contributions: number; embedded: number };

/** Loads (or tops up) the sample data. Running it again adds nothing that already exists. */
export async function loadSampleData(db: Db, provider: EmbeddingProvider): Promise<SampleLoadResult> {
  const people = [];
  for (const name of SAMPLE_PEOPLE) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
    const user = await ensureUser(db, { authId: `${SAMPLE_AUTH_PREFIX}${name.toLowerCase().replace(/\s+/g, "-")}`, name });
    if (!user.onboardingComplete || !user.onboardedAt || !user.username) {
      await db
        .update(schema.users)
        .set({
          onboardingComplete: true,
          onboardedAt: user.onboardedAt ?? new Date(),
          username: user.username ?? slug,
        })
        .where(eq(schema.users.id, user.id));
    }
    people.push(user);
  }
  const ids = people.map((p) => p.id);

  // Existing sample Problems, by title, so a second run skips them.
  const existing = new Set(
    (await db.select({ title: schema.problems.title }).from(schema.problems).where(inArray(schema.problems.authorId, ids))).map((r) => r.title),
  );

  let problemsCreated = 0;
  let contributions = 0;
  let cityTurn = 0;
  for (const [i, [title, description, whoExperiences, workaround, frequency, impact, tags]] of SAMPLE_PROBLEMS.entries()) {
    const location = SAMPLE_LOCATIONS[title] ?? { reach: "place", place: SAMPLE_CITIES[cityTurn++ % SAMPLE_CITIES.length] };
    if (existing.has(title)) {
      // Sample Problems loaded before locations existed get theirs now.
      await setSampleLocation(db, ids, title, location);
      continue;
    }
    const author = people[i % people.length];
    const created = await createProblem(db, author.id, { title, description, whoExperiences, workaround, frequency, impact, tags, ...location });
    if (!created.ok) throw new Error(`Sample Problem "${title}" is invalid: ${JSON.stringify(created.errors)}`);
    problemsCreated++;

    // Roughly every fifth Problem is faced by most people, with stories: enough to be Validated.
    const popular = i % 5 === 0;
    const count = popular ? people.length - 1 : Math.floor(rand(i) * 7);
    const others = people.filter((p) => p.id !== author.id);
    for (let k = 0; k < count; k++) {
      const person = others[(i + k) % others.length];
      const experience = popular ? (k < 4 ? STORIES[k] : null) : rand(i * 31 + k) < 0.3 ? STORIES[(i + k) % STORIES.length] : null;
      const result = await contribute(db, person.id, created.problem.id, { experience });
      if (result.ok) contributions++;
    }
    // Popular Problems also get a proposed Solution with a few stars, so the demo shows Survivors.
    if (popular) {
      const solver = others[(i + 5) % others.length];
      const proposed = await proposeSolution(db, solver.id, created.problem.id, { body: FIXES[i % FIXES.length] });
      if (proposed.ok) {
        for (const fan of others.filter((p) => p.id !== solver.id).slice(0, 3 + (i % 7))) await starSolution(db, fan.id, proposed.solutionId);
      }
    }
    // Spread a little activity over the past week, so Trending has something to rank.
    if (rand(i * 7) < 0.4) {
      await recordActivity(db, { problemId: created.problem.id, kind: "contribution", actorId: author.id, at: new Date(Date.now() - rand(i * 13) * 6 * 864e5) });
    }
  }

  const embedded = await embedMissing(db, provider);
  return { people: people.length, problemsCreated, contributions, embedded };
}

/** Removes every sample person and everything they made. Real people's data is never touched. */
export async function removeSampleData(db: Db): Promise<{ people: number }> {
  const removed = await db
    .delete(schema.users)
    .where(and(like(schema.users.authId, `${SAMPLE_AUTH_PREFIX}%`)))
    .returning({ id: schema.users.id });
  return { people: removed.length };
}

/** Gives an existing sample Problem its sample location (only sample people's Problems are touched). */
async function setSampleLocation(
  db: Db,
  sampleAuthorIds: string[],
  title: string,
  location: { reach: "everywhere" } | { reach: "country"; country: string } | { reach: "place"; place: string },
) {
  const checked = checkLocation(location);
  if (!checked.ok) throw new Error(`Sample location for "${title}" is invalid: ${checked.error}`);
  await db
    .update(schema.problems)
    .set(checked.value)
    .where(and(eq(schema.problems.title, title), inArray(schema.problems.authorId, sampleAuthorIds)));
}
