import { connection, NextResponse } from "next/server";
import { getPulse } from "@/core/pulse";
import { getDb } from "@/server/db";

/** Live data for /pulse (polled every few seconds). Public facts only; never cached. */
export async function GET() {
  await connection();
  const pulse = await getPulse(await getDb());
  return NextResponse.json(pulse, { headers: { "Cache-Control": "no-store" } });
}
