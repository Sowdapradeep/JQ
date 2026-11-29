"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellIcon } from "lucide-react";
import type { NotificationView } from "@/core/notifications";
import { bellAction, markAllReadAction, markReadAction } from "@/app/(shell)/(contained)/notifications/actions";
import { formatAgo } from "@/features/problems/labels";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/ui/dropdown-menu";
import { cn } from "@/ui/cn";

/** How often the bell checks for new notifications. Realtime can replace this later. */
const POLL_MS = 30_000;

/** Bell with an unread count; opening it shows the newest notifications. */
export function NotificationBell() {
  const [data, setData] = useState<{ unread: number; recent: NotificationView[] } | null>(null);
  const router = useRouter();

  const load = useCallback(async () => {
    try {
      setData(await bellAction());
    } catch {
      // Offline for a moment; the next tick tries again.
    }
  }, []);

  useEffect(() => {
    const first = window.setTimeout(load, 0);
    const timer = window.setInterval(() => document.visibilityState === "visible" && load(), POLL_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [load]);

  if (!data) return null;
  const { unread, recent } = data;
  return (
    <DropdownMenu onOpenChange={(open) => open && load()}>
      <DropdownMenuTrigger
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        className="relative flex size-10 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <BellIcon className="size-[18px]" />
        {unread > 0 && (
          <span className="absolute top-1.5 right-1.5 flex min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] leading-4 font-bold text-white tabular-nums">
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
                load();
              }}
            >
              Mark all read
            </button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {recent.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted-foreground">Nothing yet.</p>}
        {recent.map((n) => (
          <DropdownMenuItem
            key={n.id}
            className="items-start gap-2.5 py-2.5"
            onSelect={async () => {
              await markReadAction(n.id);
              router.push(n.href);
              load();
            }}
          >
            <span aria-hidden="true" className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-brand")} />
            <span className="min-w-0">
              <span className={cn("block text-sm leading-snug", !n.read && "font-semibold")}>{n.text}</span>
              <span className="text-xs text-muted-foreground">{formatAgo(n.createdAt)}</span>
            </span>
          </DropdownMenuItem>
        ))}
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
