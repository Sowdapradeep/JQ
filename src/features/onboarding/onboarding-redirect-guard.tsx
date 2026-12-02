"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { isOnboardingExemptPath, welcomeUrl } from "@/server/auth-config";

/** Client-side safety guard so soft <Link> navigations can't bypass onboarding while incomplete. */
export function OnboardingRedirectGuard({ onboardingRequired }: { onboardingRequired: boolean }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    if (!onboardingRequired) return;
    if (isOnboardingExemptPath(pathname)) return;
    const qs = searchParams.toString();
    const target = qs ? `${pathname}?${qs}` : pathname;
    router.replace(welcomeUrl(target));
  }, [onboardingRequired, pathname, searchParams, router]);

  return null;
}
