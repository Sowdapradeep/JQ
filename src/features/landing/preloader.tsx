"use client";

import { useEffect } from "react";

/** Points of the constellation (viewBox 0 0 200 120) and the order its lines draw in. */
const NODES = [
  [100, 60],
  [42, 34],
  [70, 92],
  [146, 28],
  [168, 82],
  [18, 78],
  [124, 104],
] as const;
const LINKS = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 4],
  [1, 2],
] as const;
const WORD = "connectify";

/** When the circle starts opening, and when the intro is gone (ms). Keep in sync with globals.css. */
const OPEN_AT = 1150;
const DONE_AT = 1850;

/**
 * First visit of a session: on a dark screen, points of light appear and lines draw between them
 * (people connecting over a problem), the name rises letter by letter, then a circle opens from the
 * centre onto the dark hero. Animated in CSS; this component only times the exit. It never blocks
 * clicks (pointer-events: none) and only shows when the head script asked for it.
 */
export function Preloader() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.intro !== "1") return;
    const open = window.setTimeout(() => (root.dataset.introOpen = "1"), OPEN_AT);
    const done = window.setTimeout(() => {
      delete root.dataset.intro;
      delete root.dataset.introOpen;
    }, DONE_AT);
    // Only cancel the timers: React runs effects twice in development, and removing the
    // attribute here would hide the intro the moment the page hydrates.
    return () => {
      clearTimeout(open);
      clearTimeout(done);
    };
  }, []);

  return (
    <div aria-hidden="true" className="intro-curtain pointer-events-none fixed inset-0 z-[100] hidden flex-col items-center justify-center bg-[#03040a] text-[#f4efe9]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(40%_40%_at_50%_45%,rgba(124,92,255,0.35),transparent_70%)]" />
      <svg viewBox="0 0 200 120" className="intro-constellation relative w-[min(78vw,520px)]">
        {LINKS.map(([a, b], i) => (
          <line
            key={i}
            x1={NODES[a][0]}
            y1={NODES[a][1]}
            x2={NODES[b][0]}
            y2={NODES[b][1]}
            pathLength={1}
            style={{ "--i": i } as React.CSSProperties}
          />
        ))}
        {NODES.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i === 0 ? 5 : 2.6} className={i === 0 ? "core" : undefined} style={{ "--i": i } as React.CSSProperties} />
        ))}
      </svg>
      <p className="intro-word relative mt-6 font-display text-[clamp(2.5rem,7vw,5rem)] leading-none font-black tracking-tight lowercase">
        {WORD.split("").map((ch, i) => (
          <span key={i} className="split-word">
            <span style={{ "--i": i } as React.CSSProperties}>{ch}</span>
          </span>
        ))}
      </p>
    </div>
  );
}
