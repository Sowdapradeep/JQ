/**
 * Tiny scripts inlined in the root <head>. They run before first paint, so the page never flashes
 * the wrong theme or shows the landing page for a frame before the intro curtain. They live in the
 * root layout because React does not run inline scripts that it renders during client navigation.
 * This module is plain (no "use client") so server layouts get the strings directly.
 */

export const THEME_STORAGE_KEY = "cx-theme";

/** Adds `dark` to <html> when the saved theme, or the system preference, is dark. */
export const themeInitScript = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`;

/**
 * Marks <html data-intro> on every full page load (opening or refreshing any page), never for
 * reduced-motion users. Moving between pages inside the app is not a full load, so it does not
 * replay. The curtain is shown by CSS while the attribute is set; the Preloader removes it when done.
 */
export const introInitScript = `(function(){try{if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.dataset.intro='1';}}catch(e){}})();`;
