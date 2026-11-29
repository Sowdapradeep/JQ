"use client";

import { useActionState } from "react";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { NativeSelect } from "@/ui/input";
import type { OpenRoomState } from "../../clans/rooms-actions";

type ClanOption = { id: string; slug: string; name: string };

/** For Clan Owners: pick one of your Clans and open a Room for this Problem. */
export function OpenRoomForm({ action, clans }: { action: (prev: OpenRoomState, fd: FormData) => Promise<OpenRoomState>; clans: ClanOption[] }) {
  const [state, run, pending] = useActionState(action, { error: null });
  return (
    <form
      action={(fd) => {
        const chosen = clans.find((c) => c.id === fd.get("clanId"));
        fd.set("clanSlug", chosen?.slug ?? "");
        run(fd);
      }}
      className="grid gap-3"
    >
      <label htmlFor="clanId" className="text-sm font-semibold">
        Work on this in your Clan
      </label>
      <NativeSelect id="clanId" name="clanId" defaultValue={clans[0]?.id}>
        {clans.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </NativeSelect>
      <button disabled={pending} className={cn(buttonVariants({ variant: "brand" }), "w-full")}>
        Open a Room
      </button>
      {state.error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
