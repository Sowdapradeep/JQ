import { cn } from "@/ui/cn";

/* Small hand-made stickers that give headlines a playful, human feel. Decorative only. */

export function SmileySticker({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("drop-shadow-md", className)}>
      <circle cx="32" cy="32" r="30" fill="#7c9dff" stroke="#fff" strokeWidth="3" />
      <circle cx="32" cy="32" r="22" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.5" />
      <ellipse cx="24" cy="27" rx="2.6" ry="4.2" fill="#121110" />
      <ellipse cx="40" cy="27" rx="2.6" ry="4.2" fill="#121110" />
      <path d="M19 36c3.5 7.5 22.5 7.5 26 0" fill="none" stroke="#121110" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

export function SparkleSticker({ className, color = "#c9a7ff" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <path d="M24 2c1.6 11.4 10.6 20.4 22 22-11.4 1.6-20.4 10.6-22 22-1.6-11.4-10.6-20.4-22-22C13.4 22.4 22.4 13.4 24 2Z" fill={color} />
    </svg>
  );
}

/** A spiky badge with a short word on it, slightly rotated. */
export function BurstSticker({ label, className }: { label: string; className?: string }) {
  const points = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const r = i % 2 === 0 ? 48 : 40;
    return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`;
  }).join(" ");
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={cn("drop-shadow-md", className)}>
      <polygon points={points} fill="#ffd60a" stroke="#121110" strokeWidth="2.5" strokeLinejoin="round" />
      <text
        x="50"
        y="50"
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily="var(--font-epilogue), sans-serif"
        fontWeight="900"
        fontSize="17"
        fill="#121110"
      >
        {label}
      </text>
    </svg>
  );
}

/** A loose hand-drawn loop to circle a word in a headline. Place it absolutely over the word. */
export function HandCircle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true" className={cn("draw-in pointer-events-none", className)}>
      <path
        pathLength={1}
        d="M40 62C28 34 110 12 182 14c64 2 112 18 106 44-7 30-110 38-170 34C58 88 6 74 22 48 34 28 92 18 150 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
