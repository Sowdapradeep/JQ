import { Suspense } from "react";
import Link from "next/link";
import { PlusIcon } from "lucide-react";
import { landing } from "@/config/landing";
import { Button } from "@/ui/button";
import { TooltipProvider } from "@/ui/tooltip";
import { ChatButton } from "./chat-button";
import { CommandPalette } from "./command-palette";
import { MobileNav, PillNavLinks } from "./nav";
import { NotificationBell } from "./notification-bell";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu, UserMenuFallback } from "./user-menu";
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
    <header className="fixed inset-x-3 top-3 z-50 sm:inset-x-5 sm:top-5">
      <nav
        aria-label="Main"
        className="mx-auto flex h-14 max-w-6xl items-center gap-1 rounded-full border border-black/5 bg-background/92 pr-2 pl-2 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.25)] backdrop-blur-xl sm:pl-5 dark:border-white/10"
      >
        <MobileNav />
        <Link href="/" className="mr-auto pl-1 sm:pl-0">
          <Wordmark />
        </Link>
        <PillNavLinks />
        <div className="ml-auto flex items-center gap-1 lg:ml-2">
          <CommandPalette />
          <ChatButton />
          <NotificationBell />
          <span className="hidden sm:inline-flex">
            <LanguageSelect />
          </span>
          <span className="hidden sm:inline-flex">
            <ThemeToggle />
          </span>
          <Suspense fallback={<UserMenuFallback />}>
            <UserMenu />
          </Suspense>
          <Button asChild size="sm" className="ml-1 hidden h-10 px-4 sm:inline-flex">
            <Link href="/problems/new">
              <PlusIcon /> <T>Post a problem</T>
            </Link>
          </Button>
          <Button asChild size="icon" className="ml-0.5 sm:hidden" aria-label="Post a problem">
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
    <footer className="mx-2 mt-8 mb-2 rounded-[32px] bg-[#121110] px-6 pt-14 pb-8 text-[#f4efe9] sm:mx-3 sm:mb-3 sm:px-10 lg:px-16 dark:ring-1 dark:ring-white/10">
      <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <p className="font-display text-3xl font-black tracking-tight lowercase">connectify</p>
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
