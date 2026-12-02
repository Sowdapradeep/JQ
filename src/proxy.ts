import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import {
  isProtectedPath,
  signInUrl,
  supabaseConfigured,
  TEST_AUTH_COOKIE,
  testAuthIdFromCookie,
} from "@/server/auth-config";

/**
 * Runs before each page: keeps the Supabase session cookie fresh and sends
 * signed-out visitors on protected pages to /sign-in.
 * Pages still load the user themselves; this is only the fast redirect.
 */
export async function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", `${request.nextUrl.pathname}${request.nextUrl.search}`);
  const nextRequest = { headers: requestHeaders };

  let response = NextResponse.next({ request: nextRequest });
  let signedIn = Boolean(testAuthIdFromCookie(request.cookies.get(TEST_AUTH_COOKIE)?.value));

  if (!signedIn && supabaseConfigured()) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: (toSet) => {
            toSet.forEach(({ name, value }) => request.cookies.set(name, value));
            response = NextResponse.next({ request: nextRequest });
            toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          },
        },
      },
    );
    // Verifies the token (refreshing it if needed) without an extra round-trip per request.
    const { data } = await supabase.auth.getClaims();
    signedIn = Boolean(data?.claims?.sub);
  }

  if (!signedIn && isProtectedPath(request.nextUrl.pathname)) {
    const { pathname, search } = request.nextUrl;
    return NextResponse.redirect(new URL(signInUrl(pathname + search), request.url));
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
