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
  avatarUrl,
  admin = false,
}: {
  name: string;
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
          className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <Avatar src={avatarUrl} name={name} />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56">
          <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/profile">
              <UserIcon /> My profile
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/profile/edit">
              <PencilIcon /> Edit skills &amp; interests
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/settings">
              <SlidersHorizontalIcon /> Settings
            </Link>
          </DropdownMenuItem>
          {admin && (
            <DropdownMenuItem asChild>
              <Link href="/admin">
                <ShieldIcon /> Admin
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => signOutForm.current?.requestSubmit()}
          >
            <LogOutIcon /> Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
