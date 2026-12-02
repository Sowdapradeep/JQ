import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSignedInUser } from "@/server/auth";
import { isOnboardingExemptPath, welcomeUrl } from "@/server/auth-config";
import { OnboardingRedirectGuard } from "./onboarding-redirect-guard";

/**
 * First-Login Onboarding Trigger: any signed-in user with onboardingComplete === false is routed
 * to /welcome before entering any main workspace route. Rendered inside <Suspense fallback={null}>.
 */
export async function OnboardingGate() {
  const user = await getSignedInUser();
  if (!user || user.onboardingComplete) return null;

  const rawPath = (await headers()).get("x-pathname") ?? "/";
  const pathname = rawPath.split("?")[0] || "/";
  if (!isOnboardingExemptPath(pathname)) {
    redirect(welcomeUrl(rawPath));
  }

  return <OnboardingRedirectGuard onboardingRequired />;
}
