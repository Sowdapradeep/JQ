import { Suspense } from "react";
import { getClan } from "@/core/clans";
import { listTasks } from "@/core/tasks";
import { PageBody } from "@/features/page/page-body";
import { PageHeroSkeleton } from "@/features/page/page-hero";
import { loadRoom, RoomHeader } from "../room-shell";
import { TaskBoard } from "./task-board";

async function Board({ params }: { params: PageProps<"/clans/[slug]/rooms/[roomId]/tasks">["params"] }) {
  const { slug, roomId } = await params;
  const { db, user, room, base, here } = await loadRoom(slug, roomId, "tasks");
  const [tasks, clan] = await Promise.all([listTasks(db, user.id, roomId), getClan(db, slug, user.id)]);
  const members = clan ? [clan.owner, ...clan.members] : [];

  return (
    <>
      <RoomHeader room={room} base={base} current="tasks" />
      <PageBody className="lg:py-10">
        <TaskBoard roomId={room.id} returnTo={here} initial={tasks ?? []} members={members} />
      </PageBody>
    </>
  );
}

export default function TasksPage({ params }: PageProps<"/clans/[slug]/rooms/[roomId]/tasks">) {
  return (
    <Suspense fallback={<PageHeroSkeleton size="md" />}>
      <Board params={params} />
    </Suspense>
  );
}
