"use client";

import { useActionState } from "react";
import { cn } from "@/ui/cn";
import type { MembershipState } from "../actions";
import { smallButton } from "../button-styles";

type Action = () => Promise<MembershipState>;

/** One button that runs a membership action and shows its message, if it was refused. */
export function ActionButton({
  action,
  label,
  className = smallButton,
  messageClassName,
  confirm,
}: {
  action: Action;
  label: string;
  className?: string;
  messageClassName?: string;
  confirm?: string;
}) {
  const [state, run, pending] = useActionState(action, { message: null });
  return (
    <form
      action={run}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className="inline-flex flex-col gap-1"
    >
      <button disabled={pending} className={className}>
        {label}
      </button>
      {state.message && (
        <p role="alert" className={cn("text-sm font-medium text-destructive", messageClassName)}>
          {state.message}
        </p>
      )}
    </form>
  );
}
