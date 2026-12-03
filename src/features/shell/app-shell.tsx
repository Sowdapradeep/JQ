import { Suspense } from "react";
import Link from "next/link";
import { PlusIcon } from "lucide-react";
import { landing } from "@/config/landing";
import { Button } from "@/ui/button";
import { TooltipProvider } from "@/ui/tooltip";
import { CommandPalette } from "./command-palette";
import { MobileNav, PillNavLinks } from "./nav";
import { ThemeToggle } from "./theme-toggle";
import { AccountNavControls, UserMenuFallback } from "./user-menu";
import { Wordmark } from "./wordmark";
import { LanguageSelect, LanguageSwitcher, T } from "@/i18n/t";

/** Keyboard users can jump straight past the navigation. */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only z-[60] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
    >
      <T>Skip to content</T>
    </a>
  );
}

/** The floating pill navigation used on every page. Static, so pages can prerender around it. */
export function SiteNav() {
  return (
    <header className="fixed inset-x-[clamp(0.375rem,2vw,1.25rem)] top-[clamp(0.5rem,2vw,1.25rem)] z-50">
      <nav
        aria-label="Main"
        className="mx-auto flex h-[clamp(2.5rem,11vw,3.125rem)] max-w-6xl items-center justify-between gap-[clamp(0.125rem,0.8vw,0.25rem)] overflow-hidden rounded-full border border-black/5 bg-background/92 px-[clamp(0.25rem,1.5vw,0.5rem)] shadow-[0_8px_30px_-12px_rgba(0,0,0,0.25)] backdrop-blur-xl sm:h-14 sm:gap-1 sm:pr-2 sm:pl-5 dark:border-white/10"
      >
        <div className="flex min-w-0 items-center gap-[clamp(0.125rem,0.8vw,0.25rem)] sm:gap-1">
          <MobileNav />
          <Link href="/" className="min-w-0 shrink pl-0.5 sm:pl-0">
            <Wordmark />
          </Link>
        </div>
        <PillNavLinks />
        <div className="flex shrink-0 items-center gap-[clamp(0.125rem,0.8vw,0.25rem)] sm:gap-1 lg:ml-2">
          <CommandPalette />
          <span className="hidden sm:inline-flex">
            <LanguageSelect />
          </span>
          <span className="hidden sm:inline-flex">
            <ThemeToggle />
          </span>
          <Suspense fallback={<UserMenuFallback />}>
            <AccountNavControls />
          </Suspense>
          <Button asChild size="sm" className="ml-1 hidden h-10 px-4 sm:inline-flex">
            <Link href="/problems/new">
              <PlusIcon /> <T>Post a problem</T>
            </Link>
          </Button>
          <Button
            asChild
            size="icon"
            className="ml-0.5 size-[clamp(1.625rem,7.2vw,2rem)] shrink-0 sm:hidden [&_svg:not([class*='size-'])]:size-[clamp(0.875rem,3.8vw,1.05rem)]"
            aria-label="Post a problem"
          >
            <Link href="/problems/new">
              <PlusIcon />
            </Link>
          </Button>
        </div>
      </nav>
    </header>
  );
}

/** The dark footer card at the bottom of every page. */
export function SiteFooter() {
  const { footer } = landing;
  return (
    <footer className="mx-2 mt-8 mb-2 rounded-[24px] bg-[#121110] px-5 pt-10 pb-6 text-[#f4efe9] sm:mx-3 sm:mb-3 sm:rounded-[32px] sm:px-10 sm:pt-14 sm:pb-8 lg:px-16 dark:ring-1 dark:ring-white/10">
      <div className="grid gap-8 sm:gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <p className="font-display text-2xl font-black tracking-tight lowercase sm:text-3xl">connectify</p>
          <p className="mt-3 max-w-xs text-sm text-[#f4efe9]/60">
            <T>{footer.tagline}</T>
          </p>
        </div>
        {footer.columns.map((c) => (
          <nav key={c.title} aria-label={`Footer: ${c.title}`}>
            <p className="font-mono text-[11px] tracking-[0.14em] text-[#f4efe9]/50 uppercase">
              <T>{c.title}</T>
            </p>
            <ul className="mt-4 grid gap-2.5">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-[15px] text-[#f4efe9]/85 transition-colors hover:text-[#ffd60a]">
                    <T>{l.label}</T>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
        <p className="font-mono text-[11px] tracking-wider text-[#f4efe9]/60 uppercase">{footer.legal}</p>
        <LanguageSwitcher onDark className="flex gap-1" />
      </div>
    </footer>
  );
}

/** Everything around an app page: skip link, floating nav, the page, footer. */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider delayDuration={300}>
      <SkipLink />
      <SiteNav />
      <main id="main" className="min-h-[70vh]">
        {children}
      </main>
      <SiteFooter />
    </TooltipProvider>
  );
}
