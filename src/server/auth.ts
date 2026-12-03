import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getUserByAuthId, type User } from "@/core/users";
import { signInUrl, supabaseConfigured, TEST_AUTH_COOKIE, testAuthIdFromCookie, welcomeUrl } from "./auth-config";
import { getDb } from "./db";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet) => {
          try {
            toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Called from a Server Component: cookies are read-only there; the proxy refreshes them.
          }
        },
      },
    },
  );
}

/** The auth id of whoever is signed in, or null (fast-paths signed-out visitors before touching Supabase). */
const currentAuthId = cache(async (): Promise<string | null> => {
  const cookieStore = await cookies();
  const testId = testAuthIdFromCookie(cookieStore.get(TEST_AUTH_COOKIE)?.value);
  if (testId) return testId;
  if (!supabaseConfigured()) return null;
  if (!cookieStore.getAll().some((c) => c.name.startsWith("sb-"))) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
});

const readSignedInUser = cache(async (): Promise<User | null> => {
  const authId = await currentAuthId();
  if (!authId) return null;
  return getUserByAuthId(await getDb(), authId);
});

/** The signed-in Connectify user, or null when signed out. Request-deduplicated via React cache(). */
export async function getSignedInUser(): Promise<User | null> {
  await connection(); // per-request data: never prerender it
  return readSignedInUser();
}

/**
 * The signed-in user, or a redirect to sign-in that comes back to `returnTo`. Someone who has not
 * finished onboarding is sent to pick their skills and interests first, then comes back too.
 * For server actions and pages.
 */
export async function requireUser(returnTo: string): Promise<User> {
  const user = await getSignedInUser();
  if (!user) redirect(signInUrl(returnTo));
  if (!user.onboardingComplete && !returnTo.startsWith("/welcome")) redirect(welcomeUrl(returnTo));
  return user;
}

/** The signed-in admin; anyone else gets the same 404 as a page that doesn't exist. */
export async function requireAdmin(returnTo: string): Promise<User> {
  const user = await requireUser(returnTo);
  if (user.role !== "admin") notFound();
  return user;
}
