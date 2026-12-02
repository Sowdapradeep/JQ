import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { listClans } from "@/core/clans";
import { listLatestProblems } from "@/core/problems";
import { siteUrl } from "@/features/shell/site";
import { getDb } from "@/server/db";

/** Built from live data on each request: every public problem and Clan, plus the main pages. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const url = siteUrl();
  const db = await getDb();
  const [{ problems }, clans] = await Promise.all([listLatestProblems(db, { limit: 5000 }), listClans(db)]);
  return [
    { url, changeFrequency: "hourly", priority: 1 },
    ...["/problems", "/trending", "/validated", "/clans", "/universe", "/methodology"].map((path) => ({
      url: `${url}${path}`,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...problems.map((p) => ({ url: `${url}/problems/${p.id}`, lastModified: p.updatedAt, priority: 0.8 })),
    ...clans.map((c) => ({ url: `${url}/clans/${c.slug}`, priority: 0.5 })),
  ];
}
