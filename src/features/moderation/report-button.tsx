"use client";

import { useActionState, useState } from "react";
import { FlagIcon } from "lucide-react";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/ui/dialog";
import { Textarea } from "@/ui/input";
import { reportAction, type ReportState } from "./actions";

const LABELS: Record<string, string> = {
  problem: "problem",
  solution: "solution",
  comment: "comment",
  message: "message",
  precious: "Precious Problem",
  user: "person",
};

/** A quiet "Report" link that opens a short form; the report goes to the admin queue. */
export function ReportButton({ targetType, targetId, className, onDark = false }: { targetType: string; targetId: string; className?: string; onDark?: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, run, pending] = useActionState<ReportState, FormData>(reportAction.bind(null, targetType, targetId), { error: null, done: false });
  const what = LABELS[targetType] ?? "content";
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        aria-label={`Report this ${what}`}
        className={cn(
          "inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-xs font-medium transition-colors",
          onDark ? "text-white/60 hover:bg-white/10 hover:text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground",
          className,
        )}
      >
        <FlagIcon className="size-3.5" aria-hidden="true" /> Report
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Report this {what}</DialogTitle>
        {state.done ? (
          <DialogDescription>Thanks. The Connectify team will review it. Nothing changes until they do.</DialogDescription>
        ) : (
          <form action={run} className="grid gap-3">
            <DialogDescription>What is wrong with it? Spam, abuse, a scam, something false or harmful…</DialogDescription>
            <label htmlFor={`report-${targetId}`} className="sr-only">
              Reason
            </label>
            <Textarea id={`report-${targetId}`} name="reason" rows={3} required aria-invalid={Boolean(state.error)} />
            {state.error && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {state.error}
              </p>
            )}
            <div>
              <button disabled={pending} className={buttonVariants({ variant: "destructive", size: "sm" })}>
                Send report
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
