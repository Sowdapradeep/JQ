"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import { ArrowUpRightIcon, MenuIcon, XIcon } from "lucide-react";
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
 * Below the large breakpoint: a menu button that opens a full-screen menu of giant links that
 * rise in one after another.
 */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger asChild>
        <Button variant="ghost" size="icon" className="xl:hidden" aria-label="Open navigation">
          <MenuIcon />
        </Button>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-2 z-[95] flex flex-col overflow-y-auto rounded-[32px] bg-[#03040a] p-6 text-[#f4efe9] data-[state=open]:animate-fade-in sm:inset-3 sm:p-10"
        >
          <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
          <div className="flex items-center justify-between">
            <Link href="/" onClick={close}>
              <Wordmark />
            </Link>
            <DialogPrimitive.Close asChild>
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/10" aria-label="Close navigation">
                <XIcon />
              </Button>
            </DialogPrimitive.Close>
          </div>
          <nav aria-label="Menu" className="mt-10 flex-1">
            <ul className="grid gap-1">
              {PRIMARY_NAV.map((item, i) => (
                <li key={item.href} className="split-word block">
                  <Link
                    href={item.href}
                    onClick={close}
                    style={{ "--i": i } as React.CSSProperties}
                    className="group flex items-center justify-between py-1 font-display text-[clamp(2rem,8vw,3rem)] leading-none font-black tracking-tight lowercase transition-colors hover:text-[#ff6a3d]"
                  >
                    <T>{item.label}</T>
                    <ArrowUpRightIcon className="size-8 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
            <ul className="mt-10 flex flex-wrap gap-2">
              {SECONDARY_NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={close}
                    className="inline-flex rounded-full border border-white/15 px-4 py-2 text-sm text-[#f4efe9]/85 hover:bg-white/10"
                  >
                    <T>{item.label}</T>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <LanguageSwitcher onDark className="mt-10 flex flex-wrap gap-1 border-t border-white/10 pt-6" />
          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-6">
            <span className="font-mono text-[11px] tracking-[0.14em] text-[#f4efe9]/50 uppercase">Theme</span>
            <span className="text-white [&_button:hover]:bg-white/10">
              <ThemeToggle />
            </span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
