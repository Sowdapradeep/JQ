"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BadgeCheckIcon, FlagIcon, GemIcon, HandHeartIcon, LightbulbIcon, MessageSquareTextIcon, RocketIcon, StarIcon, UsersIcon } from "lucide-react";
import type { PulseCounts, PulseEvent, PulseKind } from "@/core/pulse";
import { cn } from "@/ui/cn";

type Wire = { counts: PulseCounts; events: (Omit<PulseEvent, "at"> & { at: string })[]; serverNow?: number };

const ICON: Record<PulseKind, { icon: typeof FlagIcon; tone: string }> = {
  posted: { icon: FlagIcon, tone: "bg-[#ffe3d6] text-[#b4381a]" },
  faced: { icon: HandHeartIcon, tone: "bg-[#e7e0ff] text-[#4b32c9]" },
  story: { icon: MessageSquareTextIcon, tone: "bg-[#e7e0ff] text-[#4b32c9]" },
  solution: { icon: LightbulbIcon, tone: "bg-[#fff1b8] text-[#7a5b00]" },
  star: { icon: StarIcon, tone: "bg-[#fff1b8] text-[#7a5b00]" },
  clan: { icon: UsersIcon, tone: "bg-[#dcefff] text-[#1f5fa8]" },
  room: { icon: RocketIcon, tone: "bg-[#dcefff] text-[#1f5fa8]" },
  hunt_posted: { icon: GemIcon, tone: "bg-[#d9f5e6] text-[#17784a]" },
  hunt_done: { icon: BadgeCheckIcon, tone: "bg-[#d9f5e6] text-[#17784a]" },
};

function ago(iso: string, now: number) {
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

/**
 * Watch the community live: counters, the journey from posted to solved, and every public action
 * as it happens. Polls every 4 s (paused while the tab is hidden); new items slide in highlighted.
 */
export function PulseLive({ initial }: { initial: Wire }) {
  const [data, setData] = useState(initial);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [bumped, setBumped] = useState<Set<keyof PulseCounts>>(new Set());
  // Start from the server's clock so the first render matches the HTML; tick on from there.
  const [now, setNow] = useState(() => initial.serverNow ?? 0);
  const [live, setLive] = useState(true);
  const prev = useRef(initial);

  useEffect(() => {
    let stop = false;
    const tick = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch("/pulse/feed", { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const next = (await res.json()) as Wire;
        if (stop) return;
        const known = new Set(prev.current.events.map((e) => e.id));
        setFresh(new Set(next.events.filter((e) => !known.has(e.id)).map((e) => e.id)));
        setBumped(new Set((Object.keys(next.counts) as (keyof PulseCounts)[]).filter((k) => next.counts[k] !== prev.current.counts[k])));
        prev.current = next;
        setData(next);
        setLive(true);
      } catch {
        setLive(false);
      }
      setNow(Date.now());
    };
    const id = window.setInterval(tick, 4000);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, []);

  const c = data.counts;
  const funnel: { label: string; value: number; tone: string }[] = [
    { label: "Posted", value: c.problems, tone: "bg-[#ff6a3d]" },
    { label: "Validated", value: c.validated, tone: "bg-[#7c5cff]" },
    { label: "Being solved", value: c.beingSolved + c.solved, tone: "bg-[#2f74e0]" },
    { label: "Solved", value: c.solved, tone: "bg-[#0fa678]" },
  ];
  const max = Math.max(1, c.problems);
  const tiles: { key: keyof PulseCounts; label: string }[] = [
    { key: "people", label: "People" },
    { key: "problems", label: "Problems" },
    { key: "facing", label: "“I face this too”" },
    { key: "solutions", label: "Fixes proposed" },
    { key: "clans", label: "Clans" },
    { key: "paidJobsDone", label: "Paid jobs done" },
  ];

  return (
    <div className="grid gap-8">
      <p className="flex items-center gap-2 text-sm font-medium" role="status">
        <span className={cn("size-2.5 rounded-full", live ? "animate-pulse bg-emerald-500" : "bg-amber-500")} aria-hidden="true" />
        {live ? "Live: updates every few seconds" : "Reconnecting…"}
      </p>

      <ul aria-label="Community numbers" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {tiles.map((t) => (
          <li key={t.key} className={cn("rounded-2xl border border-foreground/10 bg-card p-4 transition-colors duration-700", bumped.has(t.key) && "border-brand bg-brand/10")}>
            <p className="font-display text-3xl font-black tabular-nums">{c[t.key]}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t.label}</p>
          </li>
        ))}
      </ul>

      <section aria-labelledby="journey" className="rounded-[24px] border border-foreground/10 bg-card p-6">
        <h2 id="journey" className="font-display text-xl font-bold">
          From posted to solved
        </h2>
        <ol className="mt-5 grid gap-3">
          {funnel.map((f) => (
            <li key={f.label} className="grid grid-cols-[8rem_1fr_3rem] items-center gap-3 text-sm">
              <span className="font-medium">{f.label}</span>
              <span className="h-3 overflow-hidden rounded-full bg-muted">
                <span className={cn("block h-full rounded-full transition-[width] duration-700", f.tone)} style={{ width: `${(f.value / max) * 100}%` }} />
              </span>
              <span className="text-right font-semibold tabular-nums">{f.value}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="happening">
        <h2 id="happening" className="font-display text-xl font-bold">
          Happening now
        </h2>
        <ol className="mt-4 grid gap-2" aria-live="polite">
          {data.events.map((e) => {
            const { icon: Icon, tone } = ICON[e.kind];
            return (
              <li
                key={e.id}
                className={cn(
                  "flex items-start gap-3 rounded-2xl border border-foreground/10 bg-card px-4 py-3 transition-colors duration-1000",
                  fresh.has(e.id) && "animate-[pulse-in_0.6s_ease-out] border-brand bg-brand/5",
                )}
              >
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", tone)} aria-hidden="true">
                  <Icon className="size-4" />
                </span>
                <p className="min-w-0 flex-1 text-[15px] leading-snug">
                  <span className="font-semibold">{e.who}</span>{" "}
                  <Link href={e.href} className="underline decoration-foreground/20 underline-offset-4 hover:decoration-brand">
                    {e.text}
                  </Link>
                </p>
                <time dateTime={e.at} className="shrink-0 text-sm text-muted-foreground">
                  {ago(e.at, now)}
                </time>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
