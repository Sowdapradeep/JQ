import { NextResponse, type NextRequest } from "next/server";
import { identityFromAuthUser } from "@/core/identity";
import { mayJoin } from "@/core/invites";
import { ensureUser } from "@/core/users";
import { createSupabaseServerClient } from "@/server/auth";
import { safeNextPath, siteOrigin, supabaseConfigured, welcomeUrl } from "@/server/auth-config";
import { getDb } from "@/server/db";

/** Google/GitHub send the user back here with a one-time code. */
export async function GET(request: NextRequest) {
  const origin = siteOrigin(request.nextUrl.origin);
  const fail = (reason: string) => NextResponse.redirect(new URL(`/sign-in?error=${reason}`, origin));

  if (!supabaseConfigured()) return fail("not_configured");
  const code = request.nextUrl.searchParams.get("code");
  if (!code) return fail("missing_code");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) return fail("sign_in_failed");

  // Private testing: only invited emails (and admins) get in while PRIVATE_BETA=1.
  if (!(await mayJoin(await getDb(), data.user.email, process.env.PRIVATE_BETA === "1"))) {
    await supabase.auth.signOut();
    return fail("not_invited");
  }

  let onboarded: boolean;
  try {
    onboarded = Boolean((await ensureUser(await getDb(), identityFromAuthUser(data.user))).onboardedAt);
  } catch (err) {
    console.error("Saving the user after sign-in failed", err);
    await supabase.auth.signOut(); // don't leave a session with no Connectify user behind it
    return fail("sign_in_failed");
  }
  const next = safeNextPath(request.nextUrl.searchParams.get("next"));
  return NextResponse.redirect(new URL(onboarded || next.startsWith("/welcome") ? next : welcomeUrl(next), origin));
}
