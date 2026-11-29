"use client";

import { useOptimistic, useTransition } from "react";
import { CheckIcon, PlusIcon } from "lucide-react";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";

/**
 * Follow / Following toggle. Flips at once (optimistic) and settles when the server answers.
 * `onDark` styles it for a dark hero.
 */
export function FollowButton({
  following,
  toggle,
  labels,
  onDark = false,
}: {
  following: boolean;
  toggle: (follow: boolean) => Promise<void>;
  labels: { follow: string; following: string; unfollow: string };
  onDark?: boolean;
}) {
  const [shown, setShown] = useOptimistic(following);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-pressed={shown}
      disabled={pending}
      onClick={() =>
        start(async () => {
          setShown(!shown);
          await toggle(!shown);
        })
      }
      className={cn(
        "group",
        shown
          ? cn(buttonVariants({ variant: "outline", size: "lg" }), onDark && "border-white/25 bg-white/5 text-white hover:bg-white/15")
          : buttonVariants({ variant: onDark ? "signal" : "brand", size: "lg" }),
      )}
    >
      {shown ? <CheckIcon aria-hidden="true" /> : <PlusIcon aria-hidden="true" />}
      {shown ? (
        <>
          <span className="group-hover:hidden">{labels.following}</span>
          <span className="hidden group-hover:inline">{labels.unfollow}</span>
        </>
      ) : (
        labels.follow
      )}
    </button>
  );
}
