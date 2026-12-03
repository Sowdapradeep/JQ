"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  ExternalLinkIcon,
  HashIcon,
  MessageCircleIcon,
  SearchIcon,
  SendHorizontalIcon,
  SparklesIcon,
  UserPlusIcon,
  UsersIcon,
} from "lucide-react";
import {
  newClanRoomMessagesAction,
  newDirectMessagesAction,
  searchChatPeopleAction,
  sendClanRoomMessageAction,
  sendDirectMessageAction,
} from "@/app/(shell)/(contained)/chat/actions";
import type { ChatOverview, ChatPerson, ClanRoomChatSummary, DirectMessageView } from "@/core/chats";
import type { MessageView } from "@/core/rooms";
import { CLAN_LIMITS } from "@/core/clan-rules";
import { formatAgo } from "@/features/problems/labels";
import { useT } from "@/i18n/t";
import { Avatar } from "@/ui/avatar";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";

type ChatCategory = "all" | "friends" | "colleagues" | "clans";

type ActiveSelection =
  | { kind: "dm"; peer: ChatPerson; initialMessages: DirectMessageView[] }
  | { kind: "room"; room: ClanRoomChatSummary; initialMessages: MessageView[] }
  | null;

type NormalizedMessage = {
  id: string;
  body: string;
  createdAt: Date;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string | null;
};

const POLL_MS = 2500;
const timeFormat = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

function normalizeDm(m: DirectMessageView): NormalizedMessage {
  return {
    id: m.id,
    body: m.body,
    createdAt: new Date(m.createdAt),
    authorId: m.senderId,
    authorName: m.author.name,
    authorAvatarUrl: m.author.avatarUrl,
  };
}

function normalizeRoom(m: MessageView): NormalizedMessage {
  return {
    id: m.id,
    body: m.body,
    createdAt: new Date(m.createdAt),
    authorId: m.author.id,
    authorName: m.author.name,
    authorAvatarUrl: m.author.avatarUrl,
  };
}

export function ChatWorkspace({
  meId,
  overview,
  selection,
  hasExplicitSelection = Boolean(selection),
}: {
  meId: string;
  overview: ChatOverview;
  selection: ActiveSelection;
  hasExplicitSelection?: boolean;
}) {
  const t = useT();

  const [category, setCategory] = useState<ChatCategory>(selection?.kind === "room" ? "clans" : "all");
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<ChatPerson[]>([]);
  const [searching, setSearching] = useState(false);

  const selectionKey = selection ? (selection.kind === "dm" ? `dm:${selection.peer.id}` : `room:${selection.room.roomId}`) : "none";

  // Live member lookup when typing in the sidebar search bar.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const people = await searchChatPeopleAction(q);
        if (!cancelled) setSearchResults(people);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const handleQueryChange = (next: string) => {
    setQuery(next);
    if (next.trim().length < 2) {
      setSearchResults([]);
      setSearching(false);
    } else {
      setSearching(true);
    }
  };

  const qLower = query.trim().toLowerCase();

  const filteredThreads = useMemo(
    () =>
      overview.threads.filter((th) => {
        if (category === "clans") return false;
        if (category === "friends" && th.relation !== "friend" && th.relation !== "both") return false;
        if (category === "colleagues" && th.relation !== "colleague" && th.relation !== "both") return false;
        if (!qLower) return true;
        return (
          th.peer.name.toLowerCase().includes(qLower) ||
          (th.peer.username?.toLowerCase().includes(qLower) ?? false) ||
          th.sharedClans.some((c) => c.toLowerCase().includes(qLower))
        );
      }),
    [overview.threads, category, qLower],
  );

  const threadPeerIds = useMemo(() => new Set(overview.threads.map((t) => t.peer.id)), [overview.threads]);

  const filteredFriends = useMemo(
    () =>
      overview.friends.filter((f) => {
        if (category !== "all" && category !== "friends") return false;
        if (category === "all" && !qLower && threadPeerIds.has(f.person.id)) return false;
        if (!qLower) return true;
        return (
          f.person.name.toLowerCase().includes(qLower) ||
          (f.person.username?.toLowerCase().includes(qLower) ?? false)
        );
      }),
    [overview.friends, category, qLower, threadPeerIds],
  );

  const filteredColleagues = useMemo(
    () =>
      overview.colleagues.filter((c) => {
        if (category !== "all" && category !== "colleagues") return false;
        if (category === "all" && !qLower && threadPeerIds.has(c.person.id)) return false;
        if (!qLower) return true;
        return (
          c.person.name.toLowerCase().includes(qLower) ||
          (c.person.username?.toLowerCase().includes(qLower) ?? false) ||
          c.clans.some((cl) => cl.name.toLowerCase().includes(qLower))
        );
      }),
    [overview.colleagues, category, qLower, threadPeerIds],
  );

  const filteredRooms = useMemo(
    () =>
      overview.clanRooms.filter((r) => {
        if (category !== "all" && category !== "clans") return false;
        if (!qLower) return true;
        return r.clanName.toLowerCase().includes(qLower) || r.roomName.toLowerCase().includes(qLower);
      }),
    [overview.clanRooms, category, qLower],
  );

  const filteredSuggestedPeople = useMemo(
    () =>
      (overview.suggestedPeople ?? []).filter((p) => {
        if (category === "clans" || category === "colleagues") return false;
        if (qLower.length >= 2) return false;
        if (!qLower) return true;
        return p.name.toLowerCase().includes(qLower) || (p.username?.toLowerCase().includes(qLower) ?? false);
      }),
    [overview.suggestedPeople, category, qLower],
  );

  const filteredSuggestedClans = useMemo(
    () =>
      (overview.suggestedClans ?? []).filter((c) => {
        if (category !== "all" && category !== "clans") return false;
        if (!qLower) return true;
        return c.name.toLowerCase().includes(qLower);
      }),
    [overview.suggestedClans, category, qLower],
  );

  const TABS: { id: ChatCategory; label: string }[] = [
    { id: "all", label: "All" },
    { id: "friends", label: "Friends" },
    { id: "colleagues", label: "Colleagues" },
    { id: "clans", label: "Clans" },
  ];

  const showConversationOnMobile = hasExplicitSelection && Boolean(selection);

  return (
    <div className="grid h-[calc(100dvh-6rem)] min-h-[26rem] grid-cols-1 overflow-hidden rounded-[20px] border border-foreground/10 bg-card shadow-[0_18px_40px_-28px_rgba(0,0,0,0.35)] sm:h-[calc(100vh-9rem)] sm:min-h-[34rem] sm:rounded-[28px] md:grid-cols-[20rem_minmax(0,1fr)] lg:grid-cols-[22rem_minmax(0,1fr)]">
      {/* Left sidebar: All chats, Friends, Colleagues, and Clans */}
      <aside
        className={cn(
          "flex min-h-0 flex-col border-foreground/10 bg-muted/20 md:border-r",
          showConversationOnMobile ? "hidden md:flex" : "flex",
        )}
      >
        <div className="border-b border-foreground/10 p-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="font-display text-2xl font-black tracking-tight lowercase">{t("chats")}</h1>
            <Link href="/feed" className="text-xs font-semibold text-muted-foreground hover:text-foreground">
              {t("Back to feed")}
            </Link>
          </div>

          <div className="relative mt-3">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder={t("Search friends, colleagues, clans…")}
              aria-label={t("Search friends, colleagues, clans…")}
              className="h-9 w-full rounded-full border border-foreground/12 bg-card pr-3 pl-9 text-sm outline-none focus:border-brand"
            />
          </div>

          <div className="mt-3 flex gap-1 overflow-x-auto" role="tablist" aria-label="Chat filter">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={category === tab.id}
                onClick={() => setCategory(tab.id)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors",
                  category === tab.id
                    ? "bg-foreground text-background"
                    : "bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {t(tab.label)}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-3">
          {/* Active DM threads */}
          {filteredThreads.length > 0 && (
            <section>
              <p className="px-2 pb-1.5 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                {t("Direct messages")}
              </p>
              <ul className="grid gap-1">
                {filteredThreads.map((th) => {
                  const active = selection?.kind === "dm" && selection.peer.id === th.peer.id;
                  return (
                    <li key={th.peer.id}>
                      <Link
                        href={`/chat?dm=${th.peer.id}`}
                        className={cn(
                          "flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors",
                          active ? "bg-brand/12 ring-1 ring-brand/30" : "hover:bg-muted/70",
                        )}
                      >
                        <Avatar src={th.peer.avatarUrl} name={th.peer.name} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-semibold">{th.peer.name}</span>
                            {th.lastMessage && (
                              <span className="shrink-0 text-[10px] text-muted-foreground">
                                {formatAgo(new Date(th.lastMessage.createdAt))}
                              </span>
                            )}
                          </div>
                          {th.lastMessage && (
                            <p className="truncate text-xs text-muted-foreground">
                              {th.lastMessage.senderId === meId ? `${t("You")}: ` : ""}
                              {th.lastMessage.body}
                            </p>
                          )}
                        </div>
                        {th.unreadCount > 0 && (
                          <span className="flex min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[10px] font-bold text-white">
                            {th.unreadCount}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Clan Rooms */}
          {filteredRooms.length > 0 && (
            <section>
              <p className="px-2 pb-1.5 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                {t("Clan chats")}
              </p>
              <ul className="grid gap-1">
                {filteredRooms.map((rm) => {
                  const active = selection?.kind === "room" && selection.room.roomId === rm.roomId;
                  return (
                    <li key={rm.roomId}>
                      <Link
                        href={`/chat?room=${rm.roomId}`}
                        className={cn(
                          "flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors",
                          active ? "bg-brand/12 ring-1 ring-brand/30" : "hover:bg-muted/70",
                        )}
                      >
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                          {rm.kind === "general" ? <UsersIcon className="size-4" /> : <HashIcon className="size-4" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-semibold">{rm.clanName}</span>
                            {rm.lastMessage && (
                              <span className="shrink-0 text-[10px] text-muted-foreground">
                                {formatAgo(new Date(rm.lastMessage.createdAt))}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            #{rm.roomName}
                            {rm.lastMessage ? ` · ${rm.lastMessage.authorName}: ${rm.lastMessage.body}` : ""}
                          </p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Friends */}
          {filteredFriends.length > 0 && (
            <section>
              <p className="px-2 pb-1.5 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                {t("Friends")}
              </p>
              <ul className="grid gap-1">
                {filteredFriends.map((f) => {
                  const active = selection?.kind === "dm" && selection.peer.id === f.person.id;
                  return (
                    <li key={f.person.id}>
                      <Link
                        href={`/chat?dm=${f.person.id}`}
                        className={cn(
                          "flex items-center gap-3 rounded-2xl px-3 py-2 transition-colors",
                          active ? "bg-brand/12 ring-1 ring-brand/30" : "hover:bg-muted/70",
                        )}
                      >
                        <Avatar src={f.person.avatarUrl} name={f.person.name} size="sm" />
                        <div className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{f.person.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {f.person.username ? `@${f.person.username} · ` : ""}
                            {f.kind === "mutual" ? t("Mutual friend") : f.kind === "following" ? t("Following") : t("Follower")}
                          </span>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Colleagues (shared-clan mates) */}
          {filteredColleagues.length > 0 && (
            <section>
              <p className="px-2 pb-1.5 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                {t("Colleagues")}
              </p>
              <ul className="grid gap-1">
                {filteredColleagues.map((c) => {
                  const active = selection?.kind === "dm" && selection.peer.id === c.person.id;
                  return (
                    <li key={c.person.id}>
                      <Link
                        href={`/chat?dm=${c.person.id}`}
                        className={cn(
                          "flex items-center gap-3 rounded-2xl px-3 py-2 transition-colors",
                          active ? "bg-brand/12 ring-1 ring-brand/30" : "hover:bg-muted/70",
                        )}
                      >
                        <Avatar src={c.person.avatarUrl} name={c.person.name} size="sm" />
                        <div className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{c.person.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {c.clans.map((cl) => cl.name).join(", ")}
                          </span>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Global member search results OR People on Connectify directory when no query */}
          {qLower.length >= 2 ? (
            <section>
              <p className="px-2 pb-1.5 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                {searching ? t("Searching members…") : t("People on Connectify")}
              </p>
              {searchResults.length > 0 ? (
                <ul className="grid gap-1">
                  {searchResults.map((person) => {
                    const active = selection?.kind === "dm" && selection.peer.id === person.id;
                    return (
                      <li key={person.id}>
                        <Link
                          href={`/chat?dm=${person.id}`}
                          className={cn(
                            "flex items-center gap-3 rounded-2xl px-3 py-2 transition-colors",
                            active ? "bg-brand/12 ring-1 ring-brand/30" : "hover:bg-muted/70",
                          )}
                        >
                          <Avatar src={person.avatarUrl} name={person.name} size="sm" />
                          <div className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">{person.name}</span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {[person.username ? `@${person.username}` : null, person.profession].filter(Boolean).join(" · ")}
                            </span>
                          </div>
                          <UserPlusIcon className="size-4 shrink-0 text-muted-foreground" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                !searching && <p className="px-3 py-2 text-xs text-muted-foreground">{t("No matching people found.")}</p>
              )}
            </section>
          ) : (
            filteredSuggestedPeople.length > 0 && (
              <section>
                <p className="px-2 pb-1.5 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  {t("People on Connectify")}
                </p>
                <ul className="grid gap-1">
                  {filteredSuggestedPeople.map((person) => {
                    const active = selection?.kind === "dm" && selection.peer.id === person.id;
                    return (
                      <li key={person.id}>
                        <Link
                          href={`/chat?dm=${person.id}`}
                          className={cn(
                            "flex items-center gap-3 rounded-2xl px-3 py-2 transition-colors",
                            active ? "bg-brand/12 ring-1 ring-brand/30" : "hover:bg-muted/70",
                          )}
                        >
                          <Avatar src={person.avatarUrl} name={person.name} size="sm" />
                          <div className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">{person.name}</span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {[person.username ? `@${person.username}` : null, person.profession].filter(Boolean).join(" · ") ||
                                t("Tap to chat")}
                            </span>
                          </div>
                          <MessageCircleIcon className="size-4 shrink-0 text-muted-foreground" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )
          )}

          {/* Clans to discover when not yet in a Clan chat */}
          {filteredRooms.length === 0 && filteredSuggestedClans.length > 0 && (
            <section>
              <p className="px-2 pb-1.5 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                {t("Clans")}
              </p>
              <ul className="grid gap-1">
                {filteredSuggestedClans.map((clan) => (
                  <li key={clan.id}>
                    <Link
                      href={`/clans/${clan.slug}`}
                      className="flex items-center gap-3 rounded-2xl px-3 py-2 transition-colors hover:bg-muted/70"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                        <UsersIcon className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{clan.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">{t("Join clan to chat")}</span>
                      </div>
                      <ExternalLinkIcon className="size-3.5 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {filteredThreads.length === 0 &&
            filteredRooms.length === 0 &&
            filteredFriends.length === 0 &&
            filteredColleagues.length === 0 &&
            filteredSuggestedPeople.length === 0 &&
            filteredSuggestedClans.length === 0 &&
            qLower.length < 2 && (
              <div className="rounded-2xl border border-dashed border-foreground/15 p-4 text-center text-xs text-muted-foreground">
                <SparklesIcon className="mx-auto mb-2 size-5 text-brand" />
                <p>{t("Type a name above to message anyone, follow people as Friends, or join a Clan to chat with Colleagues and Teams.")}</p>
              </div>
            )}

          {(category === "colleagues" || category === "clans") &&
            filteredThreads.length === 0 &&
            filteredColleagues.length === 0 &&
            filteredRooms.length === 0 &&
            filteredSuggestedClans.length === 0 && (
              <div className="rounded-2xl border border-dashed border-foreground/15 p-4 text-center text-xs text-muted-foreground">
                <UsersIcon className="mx-auto mb-2 size-5 text-brand" />
                <p>
                  {category === "colleagues"
                    ? t("Join a Clan to connect with fellow members as Colleagues.")
                    : t("Join a Clan to access team and problem chat rooms.")}
                </p>
                <Link href="/clans" className="mt-2 inline-flex font-semibold text-brand hover:underline">
                  {t("Explore Clans")} →
                </Link>
              </div>
            )}
        </div>
      </aside>

      {/* Right pane: Active conversation */}
      <section className={cn("flex min-h-0 flex-col bg-card", !showConversationOnMobile && "hidden md:flex")}>
        {!selection ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-brand/12 text-brand">
              <MessageCircleIcon className="size-7" />
            </span>
            <h2 className="mt-4 font-display text-2xl font-black tracking-tight">{t("Your Chats")}</h2>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              {t("Pick a friend, colleague, or Clan chat from the left — or search for someone by name to start a conversation.")}
            </p>
          </div>
        ) : (
          <ChatConversation key={selectionKey} meId={meId} selection={selection} />
        )}
      </section>
    </div>
  );
}

function ChatConversation({
  meId,
  selection,
}: {
  meId: string;
  selection: Exclude<ActiveSelection, null>;
}) {
  const t = useT();
  const router = useRouter();
  const [messages, setMessages] = useState<NormalizedMessage[]>(() =>
    selection.kind === "dm" ? selection.initialMessages.map(normalizeDm) : selection.initialMessages.map(normalizeRoom),
  );
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, startSending] = useTransition();

  const listRef = useRef<HTMLDivElement>(null);
  const newestRef = useRef<NormalizedMessage | null>(messages.at(-1) ?? null);

  const mergeMessages = (incoming: NormalizedMessage[]) => {
    setMessages((prev) => {
      const seen = new Set(prev.map((m) => m.id));
      const fresh = incoming.filter((m) => !seen.has(m.id));
      if (fresh.length === 0) return prev;
      const next = [...prev, ...fresh];
      newestRef.current = next.at(-1) ?? null;
      return next;
    });
  };

  useEffect(() => {
    let stopped = false;
    const tick = async () => {
      const afterIso = newestRef.current ? newestRef.current.createdAt.toISOString() : null;
      try {
        if (selection.kind === "dm") {
          const fresh = await newDirectMessagesAction(selection.peer.id, afterIso);
          if (!stopped && fresh) mergeMessages(fresh.map(normalizeDm));
        } else {
          const fresh = await newClanRoomMessagesAction(selection.room.roomId, afterIso);
          if (!stopped && fresh) mergeMessages(fresh.map(normalizeRoom));
        }
      } catch {
        // Ignore transient network drops; next poll catches up.
      }
    };
    const id = setInterval(tick, POLL_MS);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [selection]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages.length]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    const text = draft.trim();
    if (!text) return;
    setSendError(null);

    startSending(async () => {
      if (selection.kind === "dm") {
        const res = await sendDirectMessageAction(selection.peer.id, text);
        if (!res.ok) {
          setSendError(res.error);
          return;
        }
        mergeMessages([normalizeDm(res.message)]);
        setDraft("");
        router.refresh();
      } else {
        const res = await sendClanRoomMessageAction(selection.room.roomId, text);
        if (!res.ok) {
          setSendError(res.error);
          return;
        }
        mergeMessages([normalizeRoom(res.message)]);
        setDraft("");
        router.refresh();
      }
    });
  };

  return (
    <>
      <header className="flex items-center justify-between gap-3 border-b border-foreground/10 px-4 py-3.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/chat"
            aria-label="Back to chat list"
            className="flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-muted md:hidden"
          >
            <ArrowLeftIcon className="size-4" />
          </Link>
          {selection.kind === "dm" ? (
            <>
              <Avatar src={selection.peer.avatarUrl} name={selection.peer.name} size="md" />
              <div className="min-w-0">
                <h2 className="truncate font-semibold text-foreground">{selection.peer.name}</h2>
                <p className="truncate text-xs text-muted-foreground">
                  {[selection.peer.username ? `@${selection.peer.username}` : null, selection.peer.profession]
                    .filter(Boolean)
                    .join(" · ") || t("Direct message")}
                </p>
              </div>
            </>
          ) : (
            <>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                {selection.room.kind === "general" ? <UsersIcon className="size-5" /> : <HashIcon className="size-5" />}
              </span>
              <div className="min-w-0">
                <h2 className="truncate font-semibold text-foreground">
                  {selection.room.clanName} · #{selection.room.roomName}
                </h2>
                <p className="truncate text-xs text-muted-foreground">{t("Clan chat")}</p>
              </div>
            </>
          )}
        </div>

        {selection.kind === "dm" ? (
          <Link
            href={`/people/${selection.peer.id}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-foreground/12 px-3 py-1.5 text-xs font-semibold hover:bg-muted"
          >
            {t("Profile")} <ExternalLinkIcon className="size-3.5" />
          </Link>
        ) : (
          <Link
            href={`/clans/${selection.room.clanSlug}/rooms/${selection.room.roomId}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-foreground/12 px-3 py-1.5 text-xs font-semibold hover:bg-muted"
          >
            {t("Open room")} <ExternalLinkIcon className="size-3.5" />
          </Link>
        )}
      </header>

      <div
        ref={listRef}
        role="log"
        aria-live="polite"
        aria-label="Chat messages"
        className="flex-1 space-y-3 overflow-y-auto bg-[radial-gradient(color-mix(in_oklch,var(--foreground)_7%,transparent)_1px,transparent_1px)] bg-[size:22px_22px] p-4 sm:p-6"
      >
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">
            {selection.kind === "dm"
              ? t("No messages yet. Say hello to start the conversation.")
              : t("No messages in this Clan room yet. Start the discussion.")}
          </div>
        ) : (
          messages.map((m) => {
            const mine = m.authorId === meId;
            return (
              <div key={m.id} className={cn("flex items-end gap-2", mine ? "justify-end" : "justify-start")}>
                {!mine && <Avatar src={m.authorAvatarUrl} name={m.authorName} size="xs" className="mb-1 shrink-0" />}
                <div
                  className={cn(
                    "max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-xs",
                    mine
                      ? "rounded-br-sm bg-brand text-brand-foreground"
                      : "rounded-bl-sm border border-foreground/10 bg-background text-foreground",
                  )}
                >
                  {!mine && selection.kind === "room" && (
                    <p className="mb-0.5 text-[11px] font-semibold text-brand">{m.authorName}</p>
                  )}
                  <p className="whitespace-pre-wrap break-words">{m.body}</p>
                  <p
                    className={cn(
                      "mt-1 text-right text-[10px] tabular-nums",
                      mine ? "text-brand-foreground/75" : "text-muted-foreground",
                    )}
                  >
                    {timeFormat.format(m.createdAt)}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSend} className="border-t border-foreground/10 bg-card p-3 sm:p-4">
        {sendError && (
          <p role="alert" className="mb-2 text-xs font-medium text-destructive">
            {sendError}
          </p>
        )}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={CLAN_LIMITS.message.max}
            placeholder={t("Write a message…")}
            aria-label={t("Write a message…")}
            className="h-11 min-w-0 flex-1 rounded-full border border-foreground/15 bg-muted/35 px-4 text-sm outline-none focus:border-brand focus:bg-background"
          />
          <Button
            type="submit"
            variant="brand"
            size="default"
            aria-label={t("Send")}
            disabled={sending || draft.trim().length === 0}
          >
            <SendHorizontalIcon />
            <span className="hidden sm:inline">{t("Send")}</span>
          </Button>
        </div>
      </form>
    </>
  );
}
