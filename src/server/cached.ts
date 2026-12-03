import { cacheLife, cacheTag, updateTag } from "next/cache";
import { listClanDomains, listClans, type ClanSort } from "@/core/clans";
import { getProblem, listLatestProblems, listValidatedProblems } from "@/core/problems";
import { getSettings } from "@/core/settings";
import { relatedProblems } from "@/core/similarity";
import { listTrendingProblems } from "@/core/trending";
import { getEarthProblems, getLandingStats, getProblemAreaCounts, getUniverseGraph } from "@/core/universe";
import { parseArea } from "@/core/places";
import { getDb } from "./db";

/**
 * Shared, in-memory cached reads of public community data (feeds, Trending, Validated, the
 * Universe, Clan lists, a Problem's public view). Every visitor sees the same result, so it is
 * worked out once and reused instead of querying the database on every page view.
 *
 * Fresh on purpose, not just fast:
 *  - every Server Action that changes public data calls `communityChanged()`, so the next page
 *    load recomputes (people see their own post, "I face this too" or star straight away);
 *  - entries also refresh on their own every 30 seconds, for changes made outside an action
 *    (uploads, scripts, other server instances).
 *
 * Never put anything that depends on who is looking in here (their "I face this too", their
 * Clans, notifications, search): cached functions cannot read cookies, and those stay per request.
 * Pages still call `await connection()` first, so nothing here is baked in at build time.
 */
export const COMMUNITY_TAG = "community";

/** Seconds: browsers may reuse for 30 s, the server refreshes after 30 s, entries end after 10 min. */
const COMMUNITY_LIFE = { stale: 30, revalidate: 30, expire: 600 };

function community() {
  cacheLife(COMMUNITY_LIFE);
  cacheTag(COMMUNITY_TAG);
}

/** Call from a Server Action after it changed public data; the next request reads fresh data. */
export function communityChanged() {
  updateTag(COMMUNITY_TAG);
}

export async function cachedSettings() {
  "use cache";
  community();
  return getSettings(await getDb());
}

/** `area` is the `?in=` value ("" = anywhere); each place gets its own cache entry. */
export async function cachedLatest(cursor: string | null, area = "") {
  "use cache";
  community();
  return listLatestProblems(await getDb(), { cursor, area: parseArea(area) });
}

export async function cachedTrending(area = "") {
  "use cache";
  community();
  return listTrendingProblems(await getDb(), { area: parseArea(area) });
}

export async function cachedValidated(cursor: string | null, area = "") {
  "use cache";
  community();
  return listValidatedProblems(await getDb(), { cursor, area: parseArea(area) });
}

/** "Problems in: …" picker options: aggregated directly in SQL without reading tags/contributions. */
export async function cachedAreaOptions() {
  "use cache";
  community();
  return getProblemAreaCounts(await getDb());
}

/** Lightweight summary counts for the landing Statement band. */
export async function cachedLandingStats() {
  "use cache";
  community();
  return getLandingStats(await getDb());
}

/** Lighter 55-problem subset for the decorative landing hero backdrop. */
export async function cachedHeroUniverseGraph() {
  "use cache";
  community();
  return getUniverseGraph(await getDb(), { limit: 55 });
}

export async function cachedUniverseGraph() {
  "use cache";
  community();
  return getUniverseGraph(await getDb());
}

export async function cachedEarthProblems() {
  "use cache";
  community();
  return getEarthProblems(await getDb());
}

export async function cachedClans(query: string, domain = "", sort: ClanSort = "all") {
  "use cache";
  community();
  return listClans(await getDb(), { query, domain, sort });
}

export async function cachedClanDomains() {
  "use cache";
  community();
  return listClanDomains(await getDb());
}

/** A Problem's public view (counts, Validated, status). Viewer-specific parts are read separately. */
export async function cachedProblem(id: string) {
  "use cache";
  community();
  return getProblem(await getDb(), id, await cachedSettings());
}

export async function cachedRelated(id: string) {
  "use cache";
  community();
  return relatedProblems(await getDb(), id);
}
