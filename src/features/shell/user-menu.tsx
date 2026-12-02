import Link from "next/link";
import { getSignedInUser } from "@/server/auth";
import { Button } from "@/ui/button";
import { Skeleton } from "@/ui/skeleton";
import { UserMenuDropdown } from "./user-menu-dropdown";

/** Top-bar account control: a Sign in button, or the signed-in person's avatar menu. */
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
  return <Skeleton className="size-8 rounded-full" />;
}
