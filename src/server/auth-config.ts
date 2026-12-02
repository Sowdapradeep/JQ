/**
 * Auth settings shared by the proxy and server code. No Next.js request APIs here,
 * so the proxy can import it too.
 */

export const TEST_AUTH_COOKIE = "cx_test_auth";

/** Every test-only identity starts with this, so it can never match a real Supabase user id. */
export const TEST_AUTH_PREFIX = "test|";

/** Pages that need a signed-in user. Problem pages themselves stay public. */
const PROTECTED_PATHS = [
  /^\/profile(\/|$)/,
  /^\/problems\/new\/?$/,
  /^\/problems\/[^/]+\/edit\/?$/,
  /^\/clans\/new\/?$/,
  /^\/clans\/[^/]+\/rooms(\/|$)/,
  /^\/welcome\/?$/,
];

/**
 * Test-only sign-in for browser tests. Never available in production builds,
 * and only when E2E_TEST_AUTH=1 is set explicitly.
 */
export function testAuthEnabled(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.E2E_TEST_AUTH === "1";
}

/** The test identity in a cookie value, or null if it isn't a valid test identity. */
export function testAuthIdFromCookie(value: string | undefined): string | null {
  if (!testAuthEnabled() || !value || !value.startsWith(TEST_AUTH_PREFIX)) return null;
  return value;
}

export function supabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATHS.some((p) => p.test(pathname));
}

/**
 * Where to go after signing in. Only paths on this site are allowed ("/x", never "//evil.com"
 * or "https://…"), so the link can't be used to send people to another website.
 */
export function safeNextPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return "/profile";
  return raw;
}

/** The sign-in page address that returns to `path` afterwards. */
export function signInUrl(path: string): string {
  return `/sign-in?next=${encodeURIComponent(path)}`;
}

/** The onboarding step, which returns to `path` once skills and interests are picked. */
export function welcomeUrl(path: string): string {
  return `/welcome?next=${encodeURIComponent(path)}`;
}

const ONBOARDING_EXEMPT_PREFIXES = ["/welcome", "/sign-in", "/auth/", "/terms", "/privacy"];

export function isOnboardingExemptPath(pathname: string): boolean {
  return ONBOARDING_EXEMPT_PREFIXES.some((prefix) =>
    prefix.endsWith("/") ? pathname.startsWith(prefix) : pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/** Public address of the site; falls back to the request's own origin. */
export function siteOrigin(requestOrigin: string): string {
  return process.env.NEXT_PUBLIC_SITE_URL || requestOrigin;
}
