"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";
import type { ProblemView } from "@/core/problems";
import { cn } from "@/ui/cn";

const TONES = [
  "bg-brand text-brand-foreground",
  "bg-glow text-white",
  "bg-signal text-[#121110]",
  "bg-[#121110] text-[#f4efe9] dark:bg-[#f4efe9] dark:text-[#121110]",
  "bg-[#9fe3c9] text-[#121110]",
];
const TILTS = [-3, 2, -1.5, 3, -2.5, 1.5];

/**
 * Trending problems as a row of tilted colour cards you can drag (mouse), swipe (touch) or
 * scroll through. A round "drag" cursor follows the mouse over the row.
 */
export function ProblemCarousel({ problems }: { problems: ProblemView[] }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const row = rowRef.current;
    const cursor = cursorRef.current;
    if (!row || !cursor) return;
    let down: { x: number; left: number; moved: boolean } | null = null;

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return; // touch already scrolls natively
      down = { x: e.clientX, left: row.scrollLeft, moved: false };
      row.style.scrollSnapType = "none";
    };
    const onMove = (e: PointerEvent) => {
      const rect = row.getBoundingClientRect();
      cursor.style.transform = `translate(${e.clientX - rect.left}px, ${e.clientY - rect.top}px) translate(-50%, -50%) scale(${down ? 0.85 : 1})`;
      if (!down) return;
      const dx = e.clientX - down.x;
      if (Math.abs(dx) > 4) down.moved = true;
      row.scrollLeft = down.left - dx;
    };
    const onUp = () => {
      row.style.scrollSnapType = "";
      setTimeout(() => (down = null), 0);
    };
    // A drag must not also open the card under the mouse.
    const onClick = (e: MouseEvent) => {
      if (down?.moved) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const onEnter = () => cursor.style.setProperty("opacity", "1");
    const onLeave = () => {
      cursor.style.setProperty("opacity", "0");
      onUp();
    };

    row.addEventListener("pointerdown", onDown);
    row.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    row.addEventListener("click", onClick, true);
    row.addEventListener("pointerenter", onEnter);
    row.addEventListener("pointerleave", onLeave);
    return () => {
      row.removeEventListener("pointerdown", onDown);
      row.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      row.removeEventListener("click", onClick, true);
      row.removeEventListener("pointerenter", onEnter);
      row.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div className="relative">
      <div
        ref={rowRef}
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto px-[max(1rem,calc((100vw-72rem)/2))] pt-6 pb-12 [scrollbar-width:none] md:cursor-none [&::-webkit-scrollbar]:hidden"
        role="list"
        aria-label="Trending problems"
      >
        {problems.map((p, i) => (
          <div
            key={p.id}
            role="listitem"
            className="scroll-tilt shrink-0 snap-center"
            style={{ "--tilt": `${TILTS[i % TILTS.length]}deg`, rotate: `${TILTS[i % TILTS.length]}deg` } as React.CSSProperties}
          >
            <Link
              href={`/problems/${p.id}`}
              draggable={false}
              className={cn(
                "group flex h-[420px] w-[300px] flex-col justify-between rounded-[28px] p-7 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.35)] transition-transform duration-500 select-none hover:scale-[1.03] sm:w-[340px]",
                TONES[i % TONES.length],
              )}
            >
              <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
                {p.tags.slice(0, 3).map((t) => (
                  <li key={t} className="rounded-full border border-current/25 px-2.5 py-0.5 font-mono text-[11px] tracking-wider uppercase opacity-80">
                    {t}
                  </li>
                ))}
              </ul>
              <h3 className="font-display text-[1.9rem] leading-[1.02] font-extrabold tracking-tight text-balance">{p.title}</h3>
              <div className="flex items-end justify-between">
                <p className="leading-none">
                  <span className="display block text-6xl tabular-nums">{p.facingCount}</span>
                  <span className="mt-2 block font-mono text-[11px] tracking-wider uppercase opacity-75">
                    {p.facingCount === 1 ? "person faces this" : "people face this"}
                  </span>
                </p>
                <span className="flex size-12 items-center justify-center rounded-full bg-[#121110] text-[#ffd60a] transition-transform duration-300 group-hover:rotate-45">
                  <ArrowUpRightIcon className="size-5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          </div>
        ))}
      </div>

      {/* Custom "drag" cursor (mouse only, purely visual). */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-10 hidden size-20 items-center justify-center rounded-full bg-[#121110] font-mono text-[11px] tracking-widest text-[#ffd60a] uppercase opacity-0 transition-[opacity,scale] duration-200 md:flex dark:bg-[#ffd60a] dark:text-[#121110]"
      >
        drag
      </div>
    </div>
  );
}
