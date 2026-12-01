"use client";

import { useState } from "react";
import { CheckIcon, LinkIcon, Share2Icon } from "lucide-react";
import { cn } from "@/ui/cn";
import { useT } from "@/i18n/t";

/**
 * Share a Problem outside Connectify, so more people who face it can say "I face this too".
 * Phones get the system share sheet (WhatsApp, Telegram, SMS…); elsewhere: WhatsApp and copy link.
 */
export function ShareButton({ title, path, className }: { title: string; path: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const t = useT();
  const url = () => new URL(path, window.location.origin).toString();
  const text = `Do you face this too? "${title}" — say so on Connectify:`;

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: url() });
        return;
      } catch {
        // Closed the sheet, or sharing isn't allowed here: fall through to copying.
      }
    }
    await copy();
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this link:", url());
    }
  };

  const button = "inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors";
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <button type="button" onClick={share} className={cn(button, "bg-white text-[#121110] hover:bg-white/85")}>
        <Share2Icon className="size-4" aria-hidden="true" /> {t("Share")}
      </button>
      <a
        // Full link from the start (long-press / copy also share a working address), Day 6 X6.
        href={`https://wa.me/?text=${encodeURIComponent(`${text} ${new URL(path, process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").toString()}`)}`}
        onClick={(e) => {
          // The real absolute link is only known in the browser.
          e.currentTarget.href = `https://wa.me/?text=${encodeURIComponent(`${text} ${url()}`)}`;
        }}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(button, "hidden border border-white/20 bg-white/5 text-white hover:bg-white/15 sm:inline-flex")}
      >
        WhatsApp
      </a>
      <button type="button" onClick={copy} className={cn(button, "hidden border border-white/20 bg-white/5 text-white hover:bg-white/15 sm:inline-flex")} aria-live="polite">
        {copied ? <CheckIcon className="size-4" aria-hidden="true" /> : <LinkIcon className="size-4" aria-hidden="true" />}
        {t(copied ? "Link copied" : "Copy link")}
      </button>
    </div>
  );
}
