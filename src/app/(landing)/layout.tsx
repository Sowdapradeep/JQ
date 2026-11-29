import { SmoothScroll } from "@/features/landing/smooth-scroll";
import { SiteFooter, SiteNav, SkipLink } from "@/features/shell/app-shell";
import { TooltipProvider } from "@/ui/tooltip";

/** The public landing page: full-bleed, floating nav, smooth scrolling and the intro (in the root layout). */
export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider delayDuration={300}>
      <SkipLink />
      <SmoothScroll />
      <SiteNav />
      <main id="main">{children}</main>
      <SiteFooter />
    </TooltipProvider>
  );
}
