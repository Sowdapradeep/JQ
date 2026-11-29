import { Suspense } from "react";
import { listMessages } from "@/core/rooms";
import { PageBody } from "@/features/page/page-body";
import { PageHeroSkeleton } from "@/features/page/page-hero";
import { Chat } from "./chat";
import { loadRoom, RoomHeader } from "./room-shell";

async function Room({ params }: { params: PageProps<"/clans/[slug]/rooms/[roomId]">["params"] }) {
  const { slug, roomId } = await params;
  const { db, user, room, base, here } = await loadRoom(slug, roomId, "chat");
  const messages = (await listMessages(db, user.id, roomId)) ?? [];

  return (
    <>
      <RoomHeader room={room} base={base} current="chat" />
      <PageBody className="lg:py-10">
        <Chat roomId={room.id} returnTo={here} initial={messages} meId={user.id} />
      </PageBody>
    </>
  );
}

export default function RoomPage({ params }: PageProps<"/clans/[slug]/rooms/[roomId]">) {
  return (
    <Suspense fallback={<PageHeroSkeleton size="md" />}>
      <Room params={params} />
    </Suspense>
  );
}
