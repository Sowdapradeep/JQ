import type { HeroTone } from "@/config/pages";
import { SplitText, SplitWord } from "@/features/landing/split-text";
import { T } from "@/i18n/t";
import { cn } from "@/ui/cn";

const cssVars = (vars: Record<string, string>) => vars as React.CSSProperties;

/** Colours per tone. Text colours are chosen for contrast on each background, not for variety. */
const TONES: Record<HeroTone, { frame: string; glow: string; accent: string; muted: string; chip: string }> = {
  night: {
    frame: "bg-[#03040a] text-[#f4efe9]",
    glow: "bg-[radial-gradient(45%_60%_at_78%_20%,rgba(124,92,255,0.5),transparent_70%),radial-gradient(40%_55%_at_8%_100%,rgba(239,87,43,0.32),transparent_70%)]",
    accent: "text-[#ff6a3d]",
    muted: "text-[#f4efe9]/72",
    chip: "border-white/15 bg-white/5 text-[#f4efe9]",
  },
  brand: {
    frame: "bg-[#110806] text-[#f4efe9]",
    glow: "bg-[radial-gradient(52%_70%_at_82%_14%,rgba(239,87,43,0.52),transparent_68%),radial-gradient(44%_60%_at_10%_100%,rgba(255,106,61,0.28),transparent_68%),radial-gradient(75%_70%_at_50%_45%,transparent_35%,#080504_100%)]",
    accent: "text-[#ff6a3d]",
    muted: "text-[#f4efe9]/78",
    chip: "border-[#ff6a3d]/30 bg-[#ff6a3d]/10 text-[#ffd7c8]",
  },
  clan: {
    frame: "bg-[#090612] text-[#f4efe9]",
    glow: "bg-[radial-gradient(52%_70%_at_80%_20%,rgba(124,92,255,0.48),transparent_68%),radial-gradient(44%_60%_at_14%_100%,rgba(239,87,43,0.3),transparent_68%),radial-gradient(75%_70%_at_50%_45%,transparent_35%,#05030a_100%)]",
    accent: "text-[#c4b5fd]",
    muted: "text-[#f4efe9]/78",
    chip: "border-[#c4b5fd]/30 bg-[#c4b5fd]/10 text-[#ede9fe]",
  },
  glow: {
    frame: "bg-[#6d4dff] text-white",
    glow: "bg-[radial-gradient(45%_60%_at_85%_10%,rgba(255,106,61,0.5),transparent_70%),radial-gradient(40%_60%_at_0%_100%,rgba(3,4,10,0.45),transparent_70%)]",
    accent: "text-[#ffd60a]",
    muted: "text-white/90",
    chip: "border-white/25 bg-white/10 text-white",
  },
  /** Validated: deep green ("proven"), mint accent; sits well next to the vermilion brand. */
  emerald: {
    frame: "bg-[#06281f] text-[#effaf4]",
    glow: "bg-[radial-gradient(45%_60%_at_82%_15%,rgba(52,211,153,0.35),transparent_70%),radial-gradient(40%_55%_at_5%_100%,rgba(239,87,43,0.22),transparent_70%)]",
    accent: "text-[#6ee7b7]",
    muted: "text-[#effaf4]/75",
    chip: "border-[#6ee7b7]/30 bg-[#6ee7b7]/10 text-[#d1fae5]",
  },
  /** Treasure Hunt: warm near-black with gold, like coins in the dark. */
  gold: {
    frame: "bg-[#14100a] text-[#fbf3e4]",
    glow: "bg-[radial-gradient(45%_60%_at_82%_12%,rgba(255,196,0,0.32),transparent_70%),radial-gradient(40%_55%_at_5%_100%,rgba(239,87,43,0.25),transparent_70%)]",
    accent: "text-[#ffc94d]",
    muted: "text-[#fbf3e4]/75",
    chip: "border-[#ffc94d]/35 bg-[#ffc94d]/10 text-[#ffe3a3]",
  },
  signal: {
    frame: "bg-[#ffd60a] text-[#121110]",
    glow: "bg-[radial-gradient(45%_60%_at_88%_12%,rgba(239,87,43,0.45),transparent_70%),radial-gradient(40%_60%_at_0%_100%,rgba(255,255,255,0.6),transparent_70%)]",
    accent: "text-[#5b3df5]",
    muted: "text-[#121110]/80",
    chip: "border-[#121110]/20 bg-[#121110]/5 text-[#121110]",
  },
};

export type HeroSticker = { kind: "burst"; label: string } | { kind: "smiley" } | { kind: "sparkle" };

/**
 * The framed hero at the top of every page, in the landing hero's language: a rounded colour frame
 * under soft glows, a display headline that rises in word by word with an italic serif accent,
 * a sticker, and content that fades up after it. As you scroll away the frame eases back.
 *
 * Pass `headline` for product copy (lowercase display) or `title` for user-written text such as a
 * Problem or Clan name (kept as typed, a size smaller). The heading's accessible name is always the
 * plain sentence.
 */
export function PageHero({
  tone = "night",
  eyebrow,
  headline,
  title,
  description,
  actions,
  top,
  aside,
  backdropImage = "/images/hero-constellation.svg",
  size = "lg",
  children,
  className,
}: {
  tone?: HeroTone;
  eyebrow?: React.ReactNode;
  headline?: { plain: string; accent: string; label: string };
  /** User-written heading text (e.g. a Problem title). Used instead of `headline`. */
  title?: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  /** A row above the eyebrow: breadcrumb or back link. */
  top?: React.ReactNode;
  /** A column beside the headline on large screens (meters, avatar, a form card). */
  aside?: React.ReactNode;
  /** Optional custom backdrop artwork (e.g. Clans or Treasure Hunt themed SVG). */
  backdropImage?: string;
  /** Ignored: stickers were removed from the design. Kept so existing pages still compile. */
  sticker?: HeroSticker;
  /** "md" for working pages (rooms, forms) where the content matters more than the headline. */
  size?: "lg" | "md";
  /** Extra content under the actions, e.g. tabs. */
  children?: React.ReactNode;
  className?: string;
}) {
  const t = TONES[tone];
  const plainWords = headline ? headline.plain.split(" ").length : 0;
  const badge = eyebrow && typeof eyebrow !== "string" ? eyebrow : null;
  return (
    <section
      className={cn(
        "hero-recede relative mx-2 mt-2 overflow-hidden rounded-[32px] sm:mx-3 sm:mt-3 dark:ring-1 dark:ring-white/10",
        t.frame,
        className,
      )}
    >
      {/* Cosmic / section-themed backdrop artwork */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={backdropImage}
        alt=""
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 size-full object-cover",
          backdropImage.endsWith(".svg")
            ? tone === "signal"
              ? "opacity-20 mix-blend-multiply"
              : "opacity-85 mix-blend-screen"
            : "object-right opacity-95",
        )}
      />
      {!backdropImage.endsWith(".svg") && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent" />
      )}
      <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", t.glow)} />

      <div
        className={cn(
          "relative mx-auto grid max-w-6xl gap-10 px-5 sm:px-8",
          size === "lg" ? "pt-28 pb-12 sm:pt-36 sm:pb-16 lg:pb-20" : "pt-24 pb-8 sm:pt-28 sm:pb-10",
          aside && "lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-end",
        )}
      >
        <div className="min-w-0">
          {top && (
            <div className="fade-up mb-6" style={cssVars({ "--fade-delay": "80ms" })}>
              {top}
            </div>
          )}
          {badge && (
            <div className="fade-up mb-5" style={cssVars({ "--fade-delay": "120ms" })}>
              {badge}
            </div>
          )}

          {headline ? (
            <h1
              aria-label={headline.label}
              className={cn(
                "display lowercase",
                badge || top ? "mt-2" : "mt-0",
                size === "lg" ? "text-[clamp(2.5rem,5vw,4.5rem)]" : "text-[clamp(2.2rem,4vw,3.5rem)]",
              )}
            >
              <SplitText text={headline.plain} />{" "}
              <SplitWord i={plainWords} className={cn("font-serif font-normal tracking-normal italic", t.accent)}>
                {headline.accent}
              </SplitWord>
            </h1>
          ) : title ? (
            <h1
              aria-label={title}
              className={cn(
                "display text-balance break-words",
                badge || top ? "mt-2" : "mt-0",
                size === "lg" ? "text-[clamp(2.2rem,4.2vw,3.75rem)] leading-[1.02]" : "text-[clamp(2rem,3.6vw,3rem)] leading-[1.02]",
              )}
            >
              <SplitText text={title} />
            </h1>
          ) : null}

          {description && (
            <div
              className={cn("fade-up mt-6 max-w-2xl text-lg leading-relaxed text-pretty sm:text-xl", t.muted)}
              style={cssVars({ "--fade-delay": "450ms" })}
            >
              {typeof description === "string" ? <T>{description}</T> : description}
            </div>
          )}
          {actions && (
            <div className="fade-up mt-8 flex flex-wrap items-center gap-3" style={cssVars({ "--fade-delay": "600ms" })}>
              {actions}
            </div>
          )}
          {children && (
            <div className="fade-up mt-8" style={cssVars({ "--fade-delay": "700ms" })}>
              {children}
            </div>
          )}
        </div>

        {aside && (
          <div className="fade-up min-w-0" style={cssVars({ "--fade-delay": "550ms" })}>
            {aside}
          </div>
        )}
      </div>
    </section>
  );
}

/** Same frame and height as a hero, for <Suspense> fallbacks of pages whose hero needs data. */
export function PageHeroSkeleton({ tone = "night", size = "lg" }: { tone?: HeroTone; size?: "lg" | "md" }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative mx-2 mt-2 overflow-hidden rounded-[32px] sm:mx-3 sm:mt-3",
        TONES[tone].frame,
        size === "lg" ? "h-[440px] sm:h-[520px]" : "h-[320px] sm:h-[360px]",
      )}
    >
      <div className={cn("absolute inset-0", TONES[tone].glow)} />
      <div className="relative mx-auto grid max-w-6xl gap-5 px-5 pt-28 sm:px-8 sm:pt-36">
        <div className="h-7 w-32 animate-skeleton rounded-full bg-current opacity-10" />
        <div className="h-16 w-3/4 animate-skeleton rounded-2xl bg-current opacity-10 sm:h-24" />
        <div className="h-5 w-1/2 animate-skeleton rounded-full bg-current opacity-10" />
      </div>
    </div>
  );
}

/** A chip-style link or label used on dark and colour heroes (breadcrumbs, back links). */
export const heroChip =
  "inline-flex items-center gap-1.5 rounded-full border border-current/20 bg-current/5 px-3 py-1.5 font-mono text-[11px] tracking-[0.12em] uppercase transition-colors hover:bg-current/10";
