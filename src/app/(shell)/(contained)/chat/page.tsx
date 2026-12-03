import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { listChatOverview, listDirectMessages } from "@/core/chats";
import { listMessages } from "@/core/rooms";
import { ChatWorkspace } from "@/features/chat/chat-workspace";
import { PageBody } from "@/features/page/page-body";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { Skeleton } from "@/ui/skeleton";

export const metadata: Metadata = {
  title: "Chats",
  description: "Chat with friends, colleagues, and your Clans in one place.",
  robots: { index: false },
};

function ChatSkeleton() {
  return <Skeleton className="h-[calc(100vh-9rem)] min-h-[34rem] w-full rounded-[28px]" />;
}

async function ChatContent({ searchParams }: { searchParams: PageProps<"/chat">["searchParams"] }) {
  await connection();
  const params = await searchParams;
  const dmParam = typeof params.dm === "string" ? params.dm : null;
  const roomParam = typeof params.room === "string" ? params.room : null;

  const user = await requireUser("/chat");
  const db = await getDb();
  const overview = await listChatOverview(db, user.id);

  let selection: Parameters<typeof ChatWorkspace>[0]["selection"] = null;

  if (dmParam) {
    const convo = await listDirectMessages(db, user.id, dmParam);
    if (convo) {
      selection = { kind: "dm", peer: convo.peer, initialMessages: convo.messages };
    }
  } else if (roomParam) {
    const room = overview.clanRooms.find((r) => r.roomId === roomParam);
    if (room) {
      const msgs = await listMessages(db, user.id, room.roomId);
      if (msgs) {
        selection = { kind: "room", room, initialMessages: msgs };
      }
    }
  } else if (overview.threads.length > 0) {
    const firstPeer = overview.threads[0].peer;
    const convo = await listDirectMessages(db, user.id, firstPeer.id);
    if (convo) {
      selection = { kind: "dm", peer: convo.peer, initialMessages: convo.messages };
    }
  } else if (overview.clanRooms.length > 0) {
    const firstRoom = overview.clanRooms[0];
    const msgs = await listMessages(db, user.id, firstRoom.roomId);
    if (msgs) {
      selection = { kind: "room", room: firstRoom, initialMessages: msgs };
    }
  }

  return (
    <ChatWorkspace
      meId={user.id}
      overview={overview}
      selection={selection}
      hasExplicitSelection={Boolean(dmParam || roomParam)}
    />
  );
}

export default function ChatPage({ searchParams }: PageProps<"/chat">) {
  return (
    <PageBody className="pt-18 pb-4 sm:pt-28 lg:pt-28 lg:pb-8">
      <Suspense fallback={<ChatSkeleton />}>
        <ChatContent searchParams={searchParams} />
      </Suspense>
    </PageBody>
  );
}
