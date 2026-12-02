"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { HashIcon, MessageCircleIcon, UsersIcon } from "lucide-react";
import { chatOverviewAction } from "@/app/(shell)/(contained)/chat/actions";
import type { ChatOverview } from "@/core/chats";
import { formatAgo } from "@/features/problems/labels";
import { useT } from "@/i18n/t";
import { Avatar } from "@/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";

const POLL_MS = 30_000;

/**
 * Floating-nav Chat button opening recent Friends, Colleagues, and Clan chats
 * with one-click access to the full /chat workspace.
 */
export function ChatButton() {
  const t = useT();
  const [data, setData] = useState<ChatOverview | null>(null);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await chatOverviewAction());
      setLoaded(true);
    } catch {
      // Offline briefly; retry on next poll or menu open.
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

  const unread = data?.totalUnread ?? 0;

  return (
    <DropdownMenu onOpenChange={(open) => open && load()}>
      <DropdownMenuTrigger
        aria-label={unread ? `Chats, ${unread} unread` : "Chats"}
        title={t("Chats")}
        className="relative flex size-10 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <MessageCircleIcon className="size-[18px]" />
        {unread > 0 && (
          <span className="absolute top-1.5 right-1.5 flex min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] leading-4 font-bold text-white tabular-nums">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-w-[92vw]">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>{t("Chats")}</span>
          <Link href="/chat" className="text-xs font-medium text-brand hover:underline">
            {t("Open all chats")} →
          </Link>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {loaded && !data ? (
          <DropdownMenuItem asChild>
            <Link href="/sign-in?next=/chat" className="font-medium text-brand">
              {t("Sign in to chat with friends, colleagues & clans")}
            </Link>
          </DropdownMenuItem>
        ) : (
          <>
            {data && data.threads.length > 0 && (
              <>
                <p className="px-2 py-1 font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                  {t("Direct messages")}
                </p>
                {data.threads.slice(0, 3).map((th) => (
                  <DropdownMenuItem key={th.peer.id} asChild>
                    <Link href={`/chat?dm=${th.peer.id}`} className="flex items-center gap-2.5 py-2">
                      <Avatar src={th.peer.avatarUrl} name={th.peer.name} size="xs" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-medium">{th.peer.name}</span>
                          {th.lastMessage && (
                            <span className="shrink-0 text-[10px] text-muted-foreground">
                              {formatAgo(new Date(th.lastMessage.createdAt))}
                            </span>
                          )}
                        </div>
                        {th.lastMessage && (
                          <p className="truncate text-xs text-muted-foreground">{th.lastMessage.body}</p>
                        )}
                      </div>
                      {th.unreadCount > 0 && (
                        <span className="flex min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                          {th.unreadCount}
                        </span>
                      )}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </>
            )}

            {data && data.threads.length === 0 && (data.friends.length > 0 || data.colleagues.length > 0) && (
              <>
                <p className="px-2 py-1 font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                  {t("Friends & Colleagues")}
                </p>
                {[...data.friends.map((f) => f.person), ...data.colleagues.map((c) => c.person)]
                  .filter((p, idx, arr) => arr.findIndex((x) => x.id === p.id) === idx)
                  .slice(0, 3)
                  .map((person) => (
                    <DropdownMenuItem key={person.id} asChild>
                      <Link href={`/chat?dm=${person.id}`} className="flex items-center gap-2.5 py-2">
                        <Avatar src={person.avatarUrl} name={person.name} size="xs" />
                        <div className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{person.name}</span>
                          {person.username && (
                            <span className="block truncate font-mono text-[11px] text-muted-foreground">
                              @{person.username}
                            </span>
                          )}
                        </div>
                      </Link>
                    </DropdownMenuItem>
                  ))}
              </>
            )}

            {data && data.clanRooms.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <p className="px-2 py-1 font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                  {t("Clan chats")}
                </p>
                {data.clanRooms.slice(0, 3).map((rm) => (
                  <DropdownMenuItem key={rm.roomId} asChild>
                    <Link href={`/chat?room=${rm.roomId}`} className="flex items-center gap-2.5 py-2">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                        {rm.kind === "general" ? <UsersIcon className="size-3.5" /> : <HashIcon className="size-3.5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {rm.clanName} · {rm.roomName}
                        </span>
                        {rm.lastMessage && (
                          <p className="truncate text-xs text-muted-foreground">
                            {rm.lastMessage.authorName}: {rm.lastMessage.body}
                          </p>
                        )}
                      </div>
                    </Link>
                  </DropdownMenuItem>
                ))}
              </>
            )}

            {data && data.threads.length === 0 && data.friends.length === 0 && data.colleagues.length === 0 && data.clanRooms.length === 0 && (
              <p className="px-3 py-3 text-xs text-muted-foreground">
                {t("Search Connectify members or join a Clan to start chatting.")}
              </p>
            )}

            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/chat" className="justify-center font-semibold text-brand">
                {t("Open chat workspace")}
              </Link>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
