import { mkdirSync } from "node:fs";
import path from "node:path";
import type { Db } from "@/core/db";
import { schema } from "@/core/db";

/**
 * The app's database.
 * - Normal runs: Supabase PostgreSQL via DATABASE_URL.
 * - Browser tests (DB_DRIVER=pglite): a local PGlite database on disk, migrated on start.
 * Cached on globalThis so dev hot-reloads reuse one connection.
 */
const g = globalThis as unknown as { __connectifyDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  g.__connectifyDb ??= createDb().catch((err) => {
    g.__connectifyDb = undefined; // let the next request retry instead of caching the failure
    throw err;
  });
  return g.__connectifyDb;
}

async function createDb(): Promise<Db> {
  if (process.env.DB_DRIVER === "pglite") {
    const { PGlite } = await import("@electric-sql/pglite");
    const { vector } = await import("@electric-sql/pglite-pgvector");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    // Test-only local database folder; ignored by the production file tracer.
    const dataDir = path.resolve(/*turbopackIgnore: true*/ process.env.PGLITE_DIR ?? path.join(".data", "pglite"));
    mkdirSync(path.dirname(dataDir), { recursive: true });
    const client = new PGlite(dataDir, { extensions: { vector } });
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
    return db as unknown as Db;
  }

  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. See docs/setup.md.");
  const { default: postgres } = await import("postgres");
  const { drizzle } = await import("drizzle-orm/postgres-js");
  // prepare:false is required by Supabase's connection pooler.
  return drizzle(postgres(url, { prepare: false }), { schema }) as unknown as Db;
}
