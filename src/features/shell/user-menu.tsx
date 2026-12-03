import Link from "next/link";
import { getUnreadChatCount } from "@/core/chats";
import { unreadCount } from "@/core/notifications";
import { getSignedInUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { Button } from "@/ui/button";
import { Skeleton } from "@/ui/skeleton";
import { ChatButton } from "./chat-button";
import { NotificationBell } from "./notification-bell";
import { UserMenuDropdown } from "./user-menu-dropdown";

/**
 * Top-bar account controls: Chat button, Notification bell (signed-in only), and avatar menu / Sign in.
 * Fetches unread badge counts once on the server so guests trigger zero mount requests.
 */
export async function AccountNavControls() {
  const user = await getSignedInUser();
  if (!user) {
    return (
      <>
        <ChatButton signedIn={false} initialUnread={0} />
        <Button
          asChild
          size="sm"
          variant="outline"
          className="h-[clamp(1.625rem,7.2vw,2rem)] shrink-0 px-[clamp(0.5rem,2.2vw,0.75rem)] text-[clamp(0.6875rem,3vw,0.75rem)] whitespace-nowrap sm:h-9 sm:px-3.5 sm:text-xs"
        >
          <Link href="/sign-in">Sign in</Link>
        </Button>
      </>
    );
  }

  const db = await getDb();
  const [unreadNotifications, unreadChats] = await Promise.all([
    unreadCount(db, user.id),
    getUnreadChatCount(db, user.id),
  ]);

  return (
    <>
      <ChatButton signedIn initialUnread={unreadChats} />
      <NotificationBell initialUnread={unreadNotifications} />
      <UserMenuDropdown name={user.name} username={user.username} avatarUrl={user.avatarUrl} admin={user.role === "admin"} />
    </>
  );
}

/** Kept exported for callers expecting UserMenu directly. */
export async function UserMenu() {
  const user = await getSignedInUser();
  if (!user) {
    return (
      <Button asChild size="sm" variant="outline">
        <Link href="/sign-in">Sign in</Link>
      </Button>
    );
  }
  return <UserMenuDropdown name={user.name} username={user.username} avatarUrl={user.avatarUrl} admin={user.role === "admin"} />;
}

export function UserMenuFallback() {
  return (
    <div className="flex items-center gap-1">
      <Skeleton className="size-8 rounded-full" />
      <Skeleton className="size-8 rounded-full" />
    </div>
  );
}
