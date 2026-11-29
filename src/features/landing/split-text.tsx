/**
 * Splits text into words that rise into place one after another (see `.split-word` in
 * globals.css). Pure server markup: screen readers get the plain sentence via aria-label.
 */
export function SplitText({ text, start = 0, delayMs = 0 }: { text: string; start?: number; delayMs?: number }) {
  const words = text.split(" ");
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
  return (
    <span className="split-word" aria-hidden="true">
      <span className={className} style={{ "--i": i } as React.CSSProperties}>
        {children}
      </span>
    </span>
  );
}
