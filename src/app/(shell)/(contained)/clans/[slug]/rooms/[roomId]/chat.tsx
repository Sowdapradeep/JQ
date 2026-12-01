"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { SendHorizontalIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { CLAN_LIMITS } from "@/core/clan-rules";
import type { MessageView } from "@/core/rooms";
import { buttonVariants } from "@/ui/button";
import { cn } from "@/ui/cn";
import { fieldControl } from "@/ui/input";
import { Avatar } from "../../../avatar";
import { newMessagesAction, postMessageAction } from "../../../rooms-actions";
import { ReportButton } from "@/features/moderation/report-button";

/** How often the browser asks for new messages. A Realtime subscription can replace this later. */
export const POLL_MS = 2000;

const timeFormat = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

type Props = { roomId: string; returnTo: string; initial: MessageView[]; meId: string };

export function Chat({ roomId, returnTo, initial, meId }: Props) {
  const copy = pages.room;
  const [messages, setMessages] = useState<MessageView[]>(initial);
  const [error, setError] = useState<string | null>(null);
  const [sending, startSending] = useTransition();
  const listRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  // The poll reads the newest message through a ref, so the timer runs steadily instead of
  // restarting every time a message arrives.
  const newest = useRef<MessageView | null>(initial.at(-1) ?? null);

  // Adds messages the list does not have yet, in order, de-duplicated by id (the poll overlaps on purpose).
  const merge = (incoming: MessageView[]) =>
    setMessages((current) => {
      const seen = new Set(current.map((m) => m.id));
      const fresh = incoming.filter((m) => !seen.has(m.id));
      if (fresh.length === 0) return current;
      const next = [...current, ...fresh];
      newest.current = next[next.length - 1];
      return next;
    });

  useEffect(() => {
    let stopped = false;
    const tick = async () => {
      const last = newest.current;
      try {
        const fresh = await newMessagesAction(roomId, last ? { createdAt: new Date(last.createdAt).toISOString(), id: last.id } : null);
        if (!stopped && fresh) merge(fresh);
      } catch {
        // Offline for a moment; the next tick tries again.
      }
    };
    const timer = setInterval(tick, POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [roomId]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages.length]);

  const submit = (form: HTMLFormElement) => {
    if (sending) return; // one message per send, even when Enter is pressed twice
    const body = String(new FormData(form).get("body") ?? "");
    startSending(async () => {
      const result = await postMessageAction(roomId, returnTo, body);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setError(null);
      merge([result.message]); // show your own message at once
      form.reset();
    });
  };

  return (
    <div className="flex h-[66vh] min-h-[28rem] flex-col overflow-hidden rounded-[28px] border border-foreground/10 bg-card shadow-[0_1px_0_rgba(0,0,0,0.04),0_18px_40px_-28px_rgba(0,0,0,0.35)]">
      <div
        ref={listRef}
        role="log"
        aria-live="polite"
        aria-label="Messages"
        className="flex-1 space-y-4 overflow-y-auto bg-[radial-gradient(color-mix(in_oklch,var(--foreground)_8%,transparent)_1px,transparent_1px)] bg-[size:22px_22px] p-5 sm:p-7"
      >
        {messages.length === 0 && (
          <div className="flex h-full items-center justify-center">
            <p className="rounded-full bg-signal px-5 py-2.5 font-display font-extrabold text-signal-foreground shadow-[0_10px_30px_-12px_rgba(255,214,10,0.9)]">
              {copy.noMessages}
            </p>
          </div>
        )}
        {messages.map((m) => {
          const isMe = m.author.id === meId;
          return (
            <div key={m.id} className={cn("flex items-end gap-2.5", isMe && "flex-row-reverse")}>
              <Avatar name={m.author.name} url={m.author.avatarUrl} size="sm" />
              <div className={cn("max-w-[78%] space-y-1", isMe && "text-right")}>
                <p className="font-mono text-[10px] text-muted-foreground">
                  {m.author.name} · {timeFormat.format(new Date(m.createdAt))}
                  {!isMe && <ReportButton targetType="message" targetId={m.id} className="ml-1 px-1 py-0 text-[10px]" />}
                </p>
                <p
                  className={cn(
                    "inline-block rounded-[20px] px-4 py-2.5 text-left text-[15px] leading-relaxed break-words whitespace-pre-line",
                    isMe ? "rounded-br-md bg-brand text-brand-foreground" : "rounded-bl-md bg-muted text-foreground",
                  )}
                >
                  {m.body}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <form
        ref={formRef}
        onSubmit={(e) => {
          e.preventDefault();
          submit(e.currentTarget);
        }}
        className="flex items-center gap-2 border-t border-foreground/10 bg-card p-3 sm:p-4"
        noValidate
      >
        <label htmlFor="body" className="sr-only">
          Message
        </label>
        <textarea
          id="body"
          name="body"
          rows={1}
          required
          maxLength={CLAN_LIMITS.message.max}
          placeholder={copy.messagePlaceholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "body-error" : undefined}
          className={cn(fieldControl, "min-h-12 flex-1 resize-none rounded-full py-3")}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (formRef.current) submit(formRef.current);
            }
          }}
        />
        <button disabled={sending} className={cn(buttonVariants({ variant: "brand", size: "lg" }), "px-5")}>
          <SendHorizontalIcon aria-hidden="true" />
          <span>{copy.send}</span>
        </button>
      </form>
      {error && (
        <p id="body-error" role="alert" className="bg-card px-5 pb-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
