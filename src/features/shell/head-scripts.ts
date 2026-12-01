/**
 * Tiny scripts inlined in the root <head>. They run before first paint, so the page never flashes
 * the wrong theme or shows the landing page for a frame before the intro curtain. They live in the
 * root layout because React does not run inline scripts that it renders during client navigation.
 * This module is plain (no "use client") so server layouts get the strings directly.
 */

export const THEME_STORAGE_KEY = "cx-theme";

/** Adds `dark` to <html> when the saved theme, or the system preference, is dark. */
export const themeInitScript = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`;

/** Applies the chosen language (cookie cx-lang) to <html> before first paint; see src/i18n/t.tsx. */
export const langInitScript = `(function(){try{var m=document.cookie.match(/(?:^|; )cx-lang=(ta|hi)/);if(m){document.documentElement.dataset.lang=m[1];document.documentElement.lang=m[1];}}catch(e){}})();`;

const INTRO_SEEN_KEY = "cx-intro-seen";

/**
 * Marks <html data-intro> on the first full page load of a browser session (any page), never for
 * reduced-motion users. Reloads and later visits in the same session skip it: it held every page
 * back by about 2 s (Day 1 testing). The curtain is shown by CSS while the attribute is set; the
 * Preloader removes it when done. To play it on every load again, drop the sessionStorage check.
 */
export const introInitScript = `(function(){try{if(sessionStorage.getItem('${INTRO_SEEN_KEY}')==='1')return;sessionStorage.setItem('${INTRO_SEEN_KEY}','1');if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.dataset.intro='1';}}catch(e){}})();`;
