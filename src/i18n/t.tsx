"use client";

import { useSyncExternalStore } from "react";
import { ChevronDownIcon } from "lucide-react";
import { TRANSLATIONS } from "./strings";

export const LANGS = [
  { code: "en", label: "English" },
  { code: "ta", label: "தமிழ்" },
  { code: "hi", label: "हिन्दी" },
] as const;
export type Lang = (typeof LANGS)[number]["code"];

const EVENT = "cx-lang";
export const LANG_COOKIE = "cx-lang";

/**
 * The chosen language lives on <html data-lang> (set before first paint from the cookie, see
 * head-scripts.ts). The server always renders English; after hydration text switches in place.
 */
function read(): Lang {
  const l = document.documentElement.dataset.lang;
  return l === "ta" || l === "hi" ? l : "en";
}
function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, read, () => "en");
}

/** Switch language at once, everywhere, and remember it (cookie, one year). */
export function setLang(lang: Lang) {
  document.documentElement.dataset.lang = lang;
  document.documentElement.lang = lang;
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
  window.dispatchEvent(new Event(EVENT));
}

/** Translate an English string (with optional {n}); falls back to the English. */
export function translate(lang: Lang, english: string, vars?: Record<string, string | number>): string {
  let text = english;
  if (lang !== "en") {
    // "13 people face this" is stored as "{n} people face this".
    const t = TRANSLATIONS[english] ?? (vars ? undefined : TRANSLATIONS[english.replace(/^\d+(?= )/, "{n}")]);
    const n = vars?.n ?? english.match(/^\d+/)?.[0];
    if (t) text = t[lang];
    if (n !== undefined) text = text.replace("{n}", String(n));
  }
  if (vars) for (const [k, v] of Object.entries(vars)) text = text.replace(`{${k}}`, String(v));
  return text;
}

/** For attributes and client code: `const t = useT(); t("Share")`. */
export function useT() {
  const lang = useLang();
  return (english: string, vars?: Record<string, string | number>) => translate(lang, english, vars);
}

/**
 * Wrap any English text, in server or client components: <T>I face this too</T>.
 * Untranslated text stays English, so nothing can break.
 */
export function T({ children, vars }: { children: string; vars?: Record<string, string | number> }) {
  const lang = useLang();
  return <>{translate(lang, children, vars)}</>;
}

/** English · தமிழ் · हिन्दी */
export function LanguageSwitcher({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  const lang = useLang();
  return (
    <div role="group" aria-label="Language / மொழி / भाषा" className={className}>
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          aria-pressed={lang === l.code}
          onClick={() => setLang(l.code)}
          className={
            "min-h-9 rounded-full px-3 text-sm font-semibold transition-colors " +
            (lang === l.code
              ? onDark
                ? "bg-[#f4efe9] text-[#121110]"
                : "bg-foreground text-background"
              : onDark
                ? "text-[#f4efe9]/75 hover:bg-white/10 hover:text-white"
                : "text-muted-foreground hover:bg-muted hover:text-foreground")
          }
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

/** Compact picker for the top bar; each language is written in its own script. */
export function LanguageSelect() {
  const lang = useLang();
  return (
    // One compact pill: the label and its arrow stay together.
    <span className="relative inline-flex items-center">
      <select
        aria-label="Language / மொழி / भाषा"
        value={lang}
        onChange={(e) => setLang(e.target.value as Lang)}
        className="h-9 cursor-pointer appearance-none rounded-full border border-foreground/15 bg-transparent py-0 pr-7 pl-3 text-sm font-semibold text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
      >
        <option value="en">EN</option>
        <option value="ta">தமிழ்</option>
        <option value="hi">हिन्दी</option>
      </select>
      <ChevronDownIcon className="pointer-events-none absolute right-2.5 size-3.5 text-muted-foreground" aria-hidden="true" />
    </span>
  );
}
