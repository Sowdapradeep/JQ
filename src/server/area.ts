import { cookies } from "next/headers";
import { parseArea, type Area } from "@/core/places";

/** The cookie that remembers "Problems in: …" between feeds and visits. Set by the picker. */
export const AREA_COOKIE = "cx-area";

/**
 * The place a feed is filtered to: `?in=` wins (so shared links show exactly what was shared),
 * otherwise the remembered choice, otherwise anywhere. `?in=` with no value means anywhere.
 */
export async function readArea(searchParams: Promise<Record<string, string | string[] | undefined>>): Promise<Area> {
  const { in: raw } = await searchParams;
  if (typeof raw === "string") return parseArea(raw);
  return parseArea((await cookies()).get(AREA_COOKIE)?.value);
}
