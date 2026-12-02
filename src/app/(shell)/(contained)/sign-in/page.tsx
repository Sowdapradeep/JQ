import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { pages } from "@/config/pages";
import { PageHero } from "@/features/page/page-hero";
import { redirect } from "next/navigation";
import { getSignedInUser } from "@/server/auth";
import { safeNextPath, testAuthEnabled } from "@/server/auth-config";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { Input } from "@/ui/input";
import { GitHubIcon, GoogleIcon } from "@/features/auth/provider-icons";
import { T } from "@/i18n/t";
import { signInWith } from "./actions";

export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  not_configured: "Sign-in isn't set up yet. Add the Supabase keys (see docs/setup.md).",
  sign_in_failed: "Sign-in didn't work. Please try again.",
  missing_code: "Sign-in didn't finish. Please try again.",
  not_invited: "Connectify is in a private test right now. Ask the team for an invite, then sign in with that email.",
};

const oauthButton = cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full justify-center gap-3 bg-card [&_svg]:size-5");

/** Reads ?error and ?next (request-time data, so it streams inside Suspense). */
async function SignInOptions({ searchParams }: { searchParams: PageProps<"/sign-in">["searchParams"] }) {
  const { error, next: rawNext } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : undefined;
  const next = safeNextPath(typeof rawNext === "string" ? rawNext : null);
  // Already signed in (e.g. back from GitHub, or an old tab): go where they were heading.
  if (!error && (await getSignedInUser())) redirect(next);

  return (
    <div className="grid gap-5">
      {message && (
        <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {message}
        </p>
      )}
      <div className="grid gap-2.5">
        <form action={signInWith.bind(null, "google", next)}>
          <button className={oauthButton}>
            <GoogleIcon /> <T>Continue with Google</T>
          </button>
        </form>
        <form action={signInWith.bind(null, "github", next)}>
          <button className={oauthButton}>
            <GitHubIcon /> <T>Continue with GitHub</T>
          </button>
        </form>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Connectify is for people aged 13 and over. Under 18? Use it with a parent’s or teacher’s knowledge, and never share
        personal details. By continuing you agree to the{" "}
        <Link href="/terms" className="underline underline-offset-4">Terms</Link> and{" "}
        <Link href="/privacy" className="underline underline-offset-4">Privacy</Link> notes.
      </p>

      {testAuthEnabled() && (
        <form action="/auth/test-sign-in" method="post" className="grid gap-2.5 border-t border-foreground/10 pt-5">
          <input type="hidden" name="next" value={next} />
          <label className="font-mono text-[11px] font-semibold tracking-wider text-muted-foreground uppercase" htmlFor="test-name">
            Test sign-in (development only)
          </label>
          <Input id="test-name" name="name" defaultValue="Test User" />
          <button className={cn(buttonVariants({ variant: "brand", size: "lg" }), "w-full")}>Test sign-in</button>
        </form>
      )}
    </div>
  );
}

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const copy = pages.signIn;
  return (
    <PageHero
      tone="night"
      eyebrow={copy.eyebrow}
      headline={copy.headline}
      description={copy.description}
      className="min-h-[calc(100svh-1rem)]"
      aside={
        <div className="rounded-[28px] bg-card p-6 text-card-foreground shadow-[0_30px_80px_-30px_rgba(124,92,255,0.6)] sm:p-8">
          <h2 className="font-display text-2xl font-black tracking-tight">
            <T>{copy.cardTitle}</T>
          </h2>
          <p className="mt-1.5 mb-6 text-[15px] text-muted-foreground">
            <T>{copy.cardBody}</T>
          </p>
          <Suspense fallback={<div className="h-36 animate-skeleton rounded-2xl bg-muted" aria-hidden="true" />}>
            <SignInOptions searchParams={searchParams} />
          </Suspense>
        </div>
      }
    />
  );
}
