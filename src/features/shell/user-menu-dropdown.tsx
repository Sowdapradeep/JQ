"use client";

import { useRef } from "react";
import Link from "next/link";
import {
  LogOutIcon,
  PencilIcon,
  ShieldIcon,
  SlidersHorizontalIcon,
  UserIcon,
} from "lucide-react";
import { T } from "@/i18n/t";
import { Avatar } from "@/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";

export function UserMenuDropdown({
  name,
  username,
  avatarUrl,
  admin = false,
}: {
  name: string;
  username?: string | null;
  avatarUrl: string | null;
  admin?: boolean;
}) {
  // The form lives outside the menu: choosing a menu item closes (unmounts) the menu before a
  // button inside it could submit, so signing out did nothing (Day 6, found by the owner).
  const signOutForm = useRef<HTMLFormElement>(null);
  return (
    <>
      <form ref={signOutForm} action="/auth/sign-out" method="post" hidden />
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Account menu for ${name}`}
          className="shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <Avatar src={avatarUrl} name={name} className="size-[clamp(1.5rem,6.8vw,1.875rem)] sm:size-8" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56">
          <DropdownMenuLabel className="grid gap-0.5">
            <span className="truncate">{name}</span>
            {username && <span className="truncate font-mono text-xs font-normal text-muted-foreground">@{username}</span>}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/profile">
              <UserIcon /> <T>My profile</T>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/profile/edit">
              <PencilIcon /> <T>Edit profile</T>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/settings">
              <SlidersHorizontalIcon /> <T>Settings</T>
            </Link>
          </DropdownMenuItem>
          {admin && (
            <DropdownMenuItem asChild>
              <Link href="/admin">
                <ShieldIcon /> <T>Admin</T>
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => signOutForm.current?.requestSubmit()}
          >
            <LogOutIcon /> <T>Sign out</T>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
