import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, ArrowUpRightIcon, FolderIcon, KanbanSquareIcon, MessagesSquareIcon, type LucideIcon } from "lucide-react";
import { pages } from "@/config/pages";
import type { Db } from "@/core/db";
import { getRoom, type RoomPage } from "@/core/rooms";
import type { User } from "@/core/users";
import { heroChip, PageHero } from "@/features/page/page-hero";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";

export type RoomTab = "chat" | "tasks" | "files";

/** Signs the visitor in if needed and loads the Room; non-members get the same 404 as a missing Room. */
export async function loadRoom(slug: string, roomId: string, tab: RoomTab): Promise<{ db: Db; user: User; room: RoomPage; base: string; here: string }> {
  const base = `/clans/${slug}/rooms/${roomId}`;
  const here = tab === "chat" ? base : `${base}/${tab}`;
  const user = await requireUser(here);
  const db = await getDb();
  const room = await getRoom(db, user.id, roomId);
  if (!room || room.clan.slug !== slug) notFound();
  return { db, user, room, base, here };
}

const TABS: { id: RoomTab; suffix: string; icon: LucideIcon }[] = [
  { id: "chat", suffix: "", icon: MessagesSquareIcon },
  { id: "tasks", suffix: "/tasks", icon: KanbanSquareIcon },
  { id: "files", suffix: "/files", icon: FolderIcon },
];

/** The Room's compact hero: Clan breadcrumb, Room name, link to its Problem, and the section tabs. */
export function RoomHeader({ room, base, current }: { room: RoomPage; base: string; current: RoomTab }) {
  const copy = pages.room;
  return (
    <PageHero
      tone="night"
      size="md"
      top={
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/clans/${room.clan.slug}`} className={heroChip}>
            <ArrowLeftIcon className="size-3.5" aria-hidden="true" /> {room.clan.name}
          </Link>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#4ade80]/15 px-3 py-1.5 font-mono text-[11px] tracking-[0.12em] text-[#4ade80] uppercase">
            <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-[#4ade80]" />
            {copy.live}
          </span>
        </div>
      }
      title={room.name}
      actions={
        room.kind === "problem" && room.problemId ? (
          <>
            <Link href={`/problems/${room.problemId}?clan=${room.clan.id}#propose`} className={buttonVariants({ variant: "signal" })}>
              {copy.proposeSolution}
            </Link>
            <Link
              href={`/problems/${room.problemId}`}
              className={cn(buttonVariants({ variant: "outline" }), "border-white/20 bg-white/5 text-white hover:bg-white/15")}
            >
              {copy.openProblem} <ArrowUpRightIcon aria-hidden="true" />
            </Link>
          </>
        ) : undefined
      }
    >
      <nav aria-label="Room sections" className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 p-1 backdrop-blur">
        {TABS.map((t) => {
          const Icon = t.icon;
          const label = copy.tabs[t.id];
          const tab = "inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors";
          return t.id === current ? (
            <span key={t.id} aria-current="page" className={cn(tab, "bg-[#f4efe9] text-[#121110]")}>
              <Icon className="size-4 text-brand" aria-hidden="true" />
              {label}
            </span>
          ) : (
            <Link key={t.id} href={`${base}${t.suffix}`} className={cn(tab, "text-[#f4efe9]/75 hover:text-white")}>
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>
    </PageHero>
  );
}
