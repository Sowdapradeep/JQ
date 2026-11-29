/**
 * Loads or removes the sample Problems used for private testing and launch.
 *
 *   npm run sample-data -- load      add sample people and Problems (safe to run again)
 *   npm run sample-data -- remove    delete every sample person and everything they made
 *   npm run sample-data -- embed     embed any Problem missing a vector (e.g. after switching provider)
 *
 * Uses the same database settings as the app (.env.local, or DB_DRIVER=pglite for a local one).
 */
import { loadSampleData, removeSampleData } from "@/core/sample-data";
import { embedMissing } from "@/core/similarity";
import { getEmbeddingProvider } from "@/server/ai";
import { getDb } from "@/server/db";

async function main() {
  const command = process.argv[2];
  const db = await getDb();
  const provider = getEmbeddingProvider();
  if (command === "load") {
    const r = await loadSampleData(db, provider);
    console.log(`Sample data ready: ${r.people} people, ${r.problemsCreated} new Problems, ${r.contributions} contributions, ${r.embedded} embedded (${provider.model}).`);
  } else if (command === "remove") {
    const r = await removeSampleData(db);
    console.log(`Removed ${r.people} sample people and everything they made.`);
  } else if (command === "embed") {
    console.log(`Embedded ${await embedMissing(db, provider)} Problems with ${provider.model}.`);
  } else {
    console.error("Usage: npm run sample-data -- load | remove | embed");
    process.exitCode = 1;
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => process.exit());
