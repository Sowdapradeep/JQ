"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellIcon } from "lucide-react";
import type { NotificationView } from "@/core/notifications";
import { bellAction, bellUnreadCountAction, markAllReadAction, markReadAction } from "@/app/(shell)/(contained)/notifications/actions";
import { formatAgo } from "@/features/problems/labels";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/ui/dropdown-menu";
import { cn } from "@/ui/cn";

/** How often the bell checks the unread count for signed-in users. */
const POLL_MS = 45_000;

/** Bell with an unread count; lazy-loads recent items when opened. */
export function NotificationBell({ initialUnread = 0 }: { initialUnread?: number }) {
  const [unread, setUnread] = useState(initialUnread);
  const [recent, setRecent] = useState<NotificationView[] | null>(null);
  const router = useRouter();

  const loadFull = useCallback(async () => {
    try {
      const res = await bellAction();
      if (res) {
        setUnread(res.unread);
        setRecent(res.recent);
      }
    } catch {
      // Offline for a moment; the next tick tries again.
    }
  }, []);

  useEffect(() => {
    const poll = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const count = await bellUnreadCountAction();
        if (count !== null) setUnread(count);
      } catch {
        // Ignore transient offline errors.
      }
    };
    const timer = window.setInterval(poll, POLL_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <DropdownMenu onOpenChange={(open) => open && loadFull()}>
      <DropdownMenuTrigger
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        className="relative flex size-[clamp(1.625rem,7.2vw,2rem)] shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring sm:size-10"
      >
        <BellIcon className="size-[clamp(0.875rem,3.8vw,1.0625rem)] sm:size-[18px]" />
        {unread > 0 && (
          <span className="absolute top-0.5 right-0.5 flex min-w-[0.875rem] items-center justify-center rounded-full bg-brand px-0.5 text-[9px] leading-3.5 font-bold text-white tabular-nums sm:top-1.5 sm:right-1.5 sm:min-w-4 sm:px-1 sm:text-[10px] sm:leading-4">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          Notifications
          {unread > 0 && (
            <button
              type="button"
              className="text-xs font-medium text-brand hover:underline"
              onClick={async () => {
                await markAllReadAction();
                loadFull();
              }}
            >
              Mark all read
            </button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {recent === null ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">Loading…</p>
        ) : recent.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">Nothing yet.</p>
        ) : (
          recent.map((n) => (
            <DropdownMenuItem
              key={n.id}
              className="items-start gap-2.5 py-2.5"
              onSelect={async () => {
                await markReadAction(n.id);
                router.push(n.href);
                loadFull();
              }}
            >
              <span aria-hidden="true" className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-brand")} />
              <span className="min-w-0">
                <span className={cn("block text-sm leading-snug", !n.read && "font-semibold")}>{n.text}</span>
                <span className="text-xs text-muted-foreground">{formatAgo(new Date(n.createdAt))}</span>
              </span>
            </DropdownMenuItem>
          ))
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/notifications" className="justify-center text-sm font-medium">
            All notifications and settings
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
