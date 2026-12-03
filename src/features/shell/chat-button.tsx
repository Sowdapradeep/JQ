"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MessageCircleIcon } from "lucide-react";
import { unreadChatCountAction } from "@/app/(shell)/(contained)/chat/actions";
import { useT } from "@/i18n/t";

const POLL_MS = 45_000;

/**
 * Floating-nav Chat link. Opens the Chat workspace directly without an intermediate chooser,
 * and polls lightly for unread counts only when signed in and the tab is visible.
 */
export function ChatButton({ signedIn = false, initialUnread = 0 }: { signedIn?: boolean; initialUnread?: number }) {
  const t = useT();
  const [polled, setPolled] = useState<{ base: number; count: number } | null>(null);
  const unread = polled && polled.base === initialUnread ? polled.count : initialUnread;

  useEffect(() => {
    if (!signedIn) return;
    const poll = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const count = await unreadChatCountAction();
        if (count !== null) setPolled({ base: initialUnread, count });
      } catch {
        // Offline briefly; retry on next poll.
      }
    };
    const timer = window.setInterval(poll, POLL_MS);
    return () => clearInterval(timer);
  }, [signedIn, initialUnread]);

  const href = signedIn ? "/chat" : "/sign-in?next=/chat";

  return (
    <Link
      href={href}
      aria-label={unread ? `Chats, ${unread} unread` : "Chats"}
      title={t("Chats")}
      className="relative flex size-[clamp(1.625rem,7.2vw,2rem)] shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring sm:size-10"
    >
      <MessageCircleIcon className="size-[clamp(0.875rem,3.8vw,1.0625rem)] sm:size-[18px]" />
      {unread > 0 && (
        <span className="absolute top-0.5 right-0.5 flex min-w-[0.875rem] items-center justify-center rounded-full bg-brand px-0.5 text-[9px] leading-3.5 font-bold text-white tabular-nums sm:top-1.5 sm:right-1.5 sm:min-w-4 sm:px-1 sm:text-[10px] sm:leading-4">
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
}
