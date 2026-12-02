import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { schema } from "@/core/db";
import { ensureUser } from "@/core/users";
import { safeNextPath, TEST_AUTH_COOKIE, TEST_AUTH_PREFIX, testAuthEnabled, welcomeUrl } from "@/server/auth-config";
import { getDb } from "@/server/db";

/** Browser-test sign-in. Returns 404 unless test auth is explicitly enabled outside production. */
export async function POST(request: NextRequest) {
  if (!testAuthEnabled()) return new NextResponse(null, { status: 404 });

  const form = await request.formData();
  const name = String(form.get("name") ?? "").trim() || "Test User";
  const authId = `${TEST_AUTH_PREFIX}${name}`; // one test account per exact name
  const db = await getDb();
  const user = await ensureUser(db, { authId, name, email: null, avatarUrl: null });
  // Browser tests of the Treasure Hunt need a verified account; only possible in test mode.
  if (form.get("verified") === "1" && !user.verifiedAt) {
    await db.update(schema.users).set({ verifiedAt: new Date() }).where(eq(schema.users.id, user.id));
  }

  const next = safeNextPath(String(form.get("next") ?? ""));
  const response = NextResponse.redirect(new URL(user.onboardingComplete || next.startsWith("/welcome") ? next : welcomeUrl(next), request.nextUrl.origin), 303);
  response.cookies.set(TEST_AUTH_COOKIE, authId, { httpOnly: true, sameSite: "lax", path: "/" });
  return response;
}
