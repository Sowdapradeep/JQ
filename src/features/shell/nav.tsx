"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import { ArrowUpRightIcon, ChevronRightIcon, MenuIcon, PlusIcon, XIcon } from "lucide-react";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";
import { isActive, PRIMARY_NAV, SECONDARY_NAV } from "./site";
import { ThemeToggle } from "./theme-toggle";
import { Wordmark } from "./wordmark";
import { LanguageSwitcher, T } from "@/i18n/t";

/**
 * The links inside the floating nav pill. The current URL is only known at request time, so the
 * highlight streams in inside <Suspense>; until then the same links render without one.
 */
export function PillNavLinks() {
  return (
    <Suspense fallback={<PillLinks pathname={null} />}>
      <ActivePillLinks />
    </Suspense>
  );
}

function ActivePillLinks() {
  return <PillLinks pathname={usePathname()} />;
}

function PillLinks({ pathname }: { pathname: string | null }) {
  return (
    <ul className="hidden items-center gap-0.5 xl:flex">
      {PRIMARY_NAV.map((item) => {
        const active = pathname !== null && isActive(item, pathname);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                active ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <T>{item.short ?? item.label}</T>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Below the xl breakpoint: a menu button that opens a compact, thumb-friendly mobile navigation sheet.
 */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-[clamp(1.625rem,7.2vw,2rem)] shrink-0 sm:size-10 xl:hidden [&_svg:not([class*='size-'])]:size-[clamp(0.9rem,4vw,1.125rem)]"
          aria-label="Open navigation"
        >
          <MenuIcon />
        </Button>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[94] bg-black/55 backdrop-blur-xs xl:hidden" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-y-2.5 left-2.5 z-[95] flex w-[min(calc(100vw-1.25rem),22rem)] flex-col overflow-y-auto rounded-[24px] border border-white/12 bg-[#0b0d14] p-4 text-[#f4efe9] shadow-2xl data-[state=open]:animate-fade-in sm:inset-y-4 sm:left-4 sm:rounded-[28px] sm:p-5 xl:hidden"
        >
          <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <Link href="/" onClick={close}>
              <Wordmark />
            </Link>
            <DialogPrimitive.Close asChild>
              <Button variant="ghost" size="icon" className="size-8 text-white hover:bg-white/10" aria-label="Close navigation">
                <XIcon className="size-4" />
              </Button>
            </DialogPrimitive.Close>
          </div>

          <Button asChild size="sm" variant="brand" className="mt-3.5 h-10 w-full justify-center text-sm font-semibold">
            <Link href="/problems/new" onClick={close}>
              <PlusIcon className="size-4" />
              <T>Post a problem</T>
            </Link>
          </Button>

          <Suspense fallback={<MobileNavList pathname={null} close={close} />}>
            <ActiveMobileNavList close={close} />
          </Suspense>

          <div className="mt-4 space-y-2.5 border-t border-white/10 pt-3.5">
            <p className="px-1 font-mono text-[10px] tracking-[0.14em] text-[#f4efe9]/50 uppercase">
              <T>Language</T>
            </p>
            <LanguageSwitcher onDark className="flex flex-wrap gap-1" />
            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2">
              <span className="font-mono text-[11px] tracking-[0.12em] text-[#f4efe9]/70 uppercase">
                <T>Theme</T>
              </span>
              <span className="text-white [&_button:hover]:bg-white/10">
                <ThemeToggle />
              </span>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function ActiveMobileNavList({ close }: { close: () => void }) {
  return <MobileNavList pathname={usePathname()} close={close} />;
}

function MobileNavList({ pathname, close }: { pathname: string | null; close: () => void }) {
  return (
    <nav aria-label="Menu" className="mt-4 flex-1 space-y-4">
      <div>
        <p className="mb-1.5 px-1 font-mono text-[10px] tracking-[0.14em] text-[#f4efe9]/50 uppercase">
          <T>Menu</T>
        </p>
        <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04]">
          {PRIMARY_NAV.map((item) => {
            const active = pathname !== null && isActive(item, pathname);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={close}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium transition-colors",
                    active ? "bg-white/12 text-white" : "text-[#f4efe9]/85 hover:bg-white/[0.06] hover:text-white",
                  )}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={cn(
                        "flex size-7 items-center justify-center rounded-lg",
                        active ? "bg-[#ef572b]/25 text-[#ff6a3d]" : "bg-white/[0.07] text-[#f4efe9]/75",
                      )}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span>
                      <T>{item.label}</T>
                    </span>
                  </span>
                  <ChevronRightIcon
                    className={cn("size-4 shrink-0 transition-opacity", active ? "text-[#ff6a3d] opacity-100" : "opacity-45")}
                    aria-hidden="true"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        <p className="mb-1.5 px-1 font-mono text-[10px] tracking-[0.14em] text-[#f4efe9]/50 uppercase">
          <T>Account</T>
        </p>
        <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04]">
          {SECONDARY_NAV.map((item) => {
            const active = pathname !== null && isActive(item, pathname);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={close}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium transition-colors",
                    active ? "bg-white/12 text-white" : "text-[#f4efe9]/85 hover:bg-white/[0.06] hover:text-white",
                  )}
                >
                  <span className="flex items-center gap-3">
                    <span className="flex size-7 items-center justify-center rounded-lg bg-white/[0.07] text-[#f4efe9]/75">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span>
                      <T>{item.label}</T>
                    </span>
                  </span>
                  <ArrowUpRightIcon className="size-4 shrink-0 opacity-45" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
