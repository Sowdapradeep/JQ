"use client";

import { useT } from "@/i18n/t";

/**
 * Splits text into words that rise into place one after another (see `.split-word` in
 * globals.css). Translates the full phrase before splitting into animated words.
 */
export function SplitText({ text, start = 0, delayMs = 0 }: { text: string; start?: number; delayMs?: number }) {
  const t = useT();
  const words = t(text).split(" ");
  return (
    <>
      {words.map((word, i) => (
        <span key={i} aria-hidden="true">
          <span className="split-word">
            <span style={{ "--i": start + i, "--base-delay": `${delayMs}ms` } as React.CSSProperties}>{word}</span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </>
  );
}

/** One word, animated like SplitText, for mixing styles inside a headline. */
export function SplitWord({ children, i, className }: { children: React.ReactNode; i: number; className?: string }) {
  const t = useT();
  const content = typeof children === "string" ? t(children) : children;
  return (
    <span className="split-word" aria-hidden="true">
      <span className={className} style={{ "--i": i } as React.CSSProperties}>
        {content}
      </span>
    </span>
  );
}
