import { Suspense } from "react";
import { SmoothScroll } from "@/features/landing/smooth-scroll";
import { OnboardingGate } from "@/features/onboarding/onboarding-gate";
import { SiteFooter, SiteNav, SkipLink } from "@/features/shell/app-shell";
import { TooltipProvider } from "@/ui/tooltip";

/** The public landing page: full-bleed, floating nav, smooth scrolling and the intro (in the root layout). */
export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider delayDuration={300}>
      <Suspense fallback={null}>
        <OnboardingGate />
      </Suspense>
      <SkipLink />
      <SmoothScroll />
      <SiteNav />
      <main id="main">{children}</main>
      <SiteFooter />
    </TooltipProvider>
  );
}
