#!/usr/bin/env node
/**
 * The browser the QA agents use to work Connectify like real people.
 * Each persona has its own browser profile (sign-in and settings persist between commands).
 * Every command does one action and then prints what is on screen, so the agent can decide what to do next.
 *
 *   node qa/browse.mjs <persona> signin [--verified]          sign in as <persona> (test sign-in; finishes the welcome step)
 *   node qa/browse.mjs <persona> goto </path>                  open a page
 *   node qa/browse.mjs <persona> look                          show the current page
 *   node qa/browse.mjs <persona> click "<visible name>"        click a button or link by its name (exact text first, then partial)
 *   node qa/browse.mjs <persona> fill "<field label>" "<text>" type into a field
 *   node qa/browse.mjs <persona> select "<field label>" "<option>"
 *   node qa/browse.mjs <persona> do "fill::<label>::<text>" "select::<label>::<option>" "click::<name>"   several steps on one page
 *                                                          (use this to fill a form AND submit it: each command reopens the page)
 *   node qa/browse.mjs <persona> upload "<file field label>" "<local file>"   (added by X4 Jaya; in do: "upload::<label>::<file>")
 *   node qa/browse.mjs <persona> press Enter|Escape|Tab
 *   node qa/browse.mjs <persona> scroll down|up
 *   node qa/browse.mjs <persona> back
 *   node qa/browse.mjs <persona> screenshot <file.png> [--full]   (do steps also: shot::f.png full::f.png hover::name tab::n scrollto::y scrolltext::text)
 * Options (put them after the persona): --phone --tablet --slow3g --dark --offline (sticky; undo with --desktop --light --fast)
 *
 * Talks only to the app over HTTP, like any user. Never touches the code or the database.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("@playwright/test");

const BASE = process.env.QA_BASE ?? "http://localhost:3400";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1")), "..");
const args = process.argv.slice(2);
const persona = args.shift();
const flags = new Set(args.filter((a) => a.startsWith("--")));
const rest = args.filter((a) => !a.startsWith("--"));
const [command, ...params] = rest;
if (!persona || !command) {
  console.log(fs.readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(2, 20).join("\n"));
  process.exit(1);
}

const profile = path.join(ROOT, ".data", "qa-profiles", persona.replace(/[^\w\- ]/g, "_"));
const state = path.join(profile, "state.json"); // remembers the last page, so `look` and `click` continue there
fs.mkdirSync(profile, { recursive: true });
const saved = fs.existsSync(state) ? JSON.parse(fs.readFileSync(state, "utf8")) : { url: "/" };
// The device sticks to the persona once chosen.
for (const d of ["--phone", "--tablet", "--slow3g", "--dark"]) if (flags.has(d)) saved[d] = true;
// --desktop / --light / --fast undo the sticky device flags (added by X7 Sana).
if (flags.has("--desktop")) { delete saved["--phone"]; delete saved["--tablet"]; }
if (flags.has("--phone")) delete saved["--tablet"];
if (flags.has("--tablet")) delete saved["--phone"];
if (flags.has("--light")) delete saved["--dark"];
if (flags.has("--fast")) delete saved["--slow3g"];

const view = saved["--phone"]
  ? { ...devices["Pixel 7"] }
  : saved["--tablet"]
    ? { viewport: { width: 768, height: 1024 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
    : { viewport: { width: 1366, height: 860 } };
delete view.defaultBrowserType;

// The laptop runs many agents at once: at most QA_MAX_BROWSERS (default 3) browsers are open at the
// same time; other commands wait their turn. Slots are files; a slot older than 3 minutes (a crashed
// command) is taken over.
const SLOTS = Number(process.env.QA_MAX_BROWSERS ?? 3);
const slotDir = path.join(ROOT, ".data", "qa-slots");
fs.mkdirSync(slotDir, { recursive: true });
let slot = null;
for (let waited = 0; !slot; waited++) {
  for (let i = 1; i <= SLOTS && !slot; i++) {
    const f = path.join(slotDir, `slot-${i}`);
    try {
      fs.writeFileSync(f, String(process.pid), { flag: "wx" });
      slot = f;
    } catch {
      try {
        if (Date.now() - fs.statSync(f).mtimeMs > 180_000) fs.rmSync(f, { force: true });
      } catch {}
    }
  }
  if (!slot) await new Promise((r) => setTimeout(r, 1000 + Math.random() * 1000));
  if (waited === 600) throw new Error("waited 10+ minutes for a free browser slot");
}
const freeSlot = () => {
  try {
    fs.rmSync(slot, { force: true });
  } catch {}
};
process.on("exit", freeSlot);
process.on("SIGINT", () => process.exit(130));
process.on("SIGTERM", () => process.exit(143));

// The light built-in browser (not full Edge), with the extras switched off.
const ctx = await chromium.launchPersistentContext(path.join(profile, "browser-lite"), {
  headless: true,
  args: ["--disable-gpu", "--disable-extensions", "--no-first-run", "--disable-background-networking", "--disable-sync", "--mute-audio", "--renderer-process-limit=2"],
  ...view,
  colorScheme: saved["--dark"] ? "dark" : "light",
  reducedMotion: "reduce", // skip the intro animation on every command
});
// Session cookies (like the sign-in) end when a browser closes; keep them between commands, as if it stayed open.
if (saved.cookies?.length) await ctx.addCookies(saved.cookies);
const page = ctx.pages()[0] ?? (await ctx.newPage());
page.setDefaultTimeout(20000);
const problems = [];
page.on("pageerror", (e) => problems.push(`page error: ${e.message.slice(0, 160)}`));
page.on("console", (m) => m.type() === "error" && !/favicon|DevTools|Failed to load resource/.test(m.text()) && problems.push(`console error: ${m.text().slice(0, 160)}`));
page.on("dialog", (d) => {
  problems.push(`dialog "${d.message()}" accepted`);
  d.accept();
});
if (saved["--slow3g"]) {
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 300, downloadThroughput: (750 * 1024) / 8, uploadThroughput: (250 * 1024) / 8 });
}

/** "/notifications", "notifications", or a path Git Bash mangled into "C:/Program Files/Git/notifications". */
function appPath(raw) {
  let u = String(raw ?? "/").split("\\").join("/");
  const mangled = u.match(/^[A-Za-z]:\/.*?\/Git(\/.*)$/);
  if (mangled) u = mangled[1];
  if (u.startsWith("http")) return u;
  return BASE + (u.startsWith("/") ? u : `/${u}`);
}
async function open(url) {
  try {
    await page.goto(appPath(url), { waitUntil: "domcontentloaded" });
  } catch (e) {
    // The app sometimes moves on by itself (a redirect after load); that is not a failure.
    if (!/ERR_ABORTED|interrupted by another navigation/.test(e.message)) throw e;
    await page.waitForLoadState("domcontentloaded").catch(() => {});
  }
  // Wait until the page is interactive (scripts loaded), like a person waiting for it to settle.
  await page.waitForLoadState("load", { timeout: 20000 }).catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  // Tamil/Hindi text switches in once the page is interactive; give slow phones a moment.
  if (await page.evaluate(() => (document.documentElement.dataset.lang ?? "en") !== "en").catch(() => false)) await page.waitForTimeout(3000);
}

/** Click like a person: radios and checkboxes styled as cards are picked by clicking their label. */
async function press(el) {
  const kind = await el.evaluate((e) => (e.tagName === "INPUT" ? e.type : "")).catch(() => "");
  if (kind === "radio" || kind === "checkbox") await el.evaluate((e) => (e.closest("label") ?? e).click());
  else {
    await el.scrollIntoViewIfNeeded().catch(() => {});
    await el.click();
  }
}

/** Find something clickable by its visible name: buttons, links, tabs, options, then any text. */
async function clickable(name) {
  for (const role of ["button", "link", "tab", "menuitem", "option", "radio", "checkbox"]) {
    const exact = page.getByRole(role, { name, exact: true }).filter({ visible: true });
    if (await exact.count()) return exact.first();
  }
  for (const role of ["button", "link"]) {
    const loose = page.getByRole(role, { name }).filter({ visible: true });
    if (await loose.count()) return loose.first();
  }
  const text = page.getByText(name, { exact: false }).filter({ visible: true });
  if (await text.count()) return text.first();
  throw new Error(`nothing visible called "${name}"`);
}
async function field(label) {
  // The page may still be rendering (slow network, dev server): keep looking for up to 10s.
  for (let tries = 0; tries < 20; tries++) {
    // Only real form controls (a list labelled "Messages" must not win over the "Message" box).
    const byLabel = page.getByLabel(label, { exact: false }).and(page.locator("input, textarea, select, [contenteditable=true]")).filter({ visible: true });
    if (await byLabel.count()) return byLabel.first();
    const byPlaceholder = page.getByPlaceholder(label, { exact: false }).filter({ visible: true });
    if (await byPlaceholder.count()) return byPlaceholder.first();
    const byRole = page.getByRole("textbox", { name: label }).filter({ visible: true });
    if (await byRole.count()) return byRole.first();
    await page.waitForTimeout(500);
  }
  throw new Error(`no field labelled "${label}"`);
}

let note = "";
try {
  if (command !== "signin" && command !== "goto") await open(saved.url ?? "/");
  switch (command) {
    case "signin": {
      const res = await page.request.post(`${BASE}/auth/test-sign-in`, { form: { name: persona, next: "/", verified: flags.has("--verified") ? "1" : "" }, maxRedirects: 0 });
      if (res.status() >= 400) throw new Error(`sign-in refused (${res.status()})`);
      await open("/welcome?next=/");
      await page.waitForTimeout(1500);
      if (await page.getByRole("group", { name: "Your skills" }).count()) {
        note = "This is a new account: the welcome page asks for skills and interests. Pick some with `click`, then click Continue.";
      } else {
        await page.waitForURL((u) => !u.pathname.startsWith("/welcome"), { timeout: 8000 }).catch(() => {});
        note = "Signed in.";
      }
      break;
    }
    case "goto":
      await open(params[0] ?? "/");
      break;
    case "look":
      break;
    case "click": {
      await press(await clickable(params[0]));
      await page.waitForTimeout(1500);
      break;
    }
    case "fill":
      await (await field(params[0])).fill(params[1] ?? "");
      break;
    case "upload": // upload "<file field label>" "<local file path>"
      await (await field(params[0])).setInputFiles(params[1]);
      await page.waitForTimeout(800);
      break;
    case "select": {
      const f = await field(params[0]);
      await f.selectOption({ label: params[1] }).catch(() => f.selectOption(params[1]));
      await page.waitForTimeout(800);
      break;
    }
    case "press":
      await page.keyboard.press(params[0] ?? "Enter");
      await page.waitForTimeout(1500);
      break;
    case "scroll":
      await page.mouse.wheel(0, params[0] === "up" ? -900 : 900);
      break;
    case "back":
      await page.goBack();
      break;
    case "do": {
      // Several steps on the same page, e.g. fill a form and submit it:
      //   do "fill::Title::Water comes at 4am" "select::How often?::Every week" "click::Post problem"
      for (const step of params) {
        const [verb, x, y] = step.split("::");
        if (verb === "fill") await (await field(x)).fill(y ?? "");
        else if (verb === "select") {
          const f = await field(x);
          await f.selectOption({ label: y }).catch(() => f.selectOption(y));
        } else if (verb === "click") {
          await press(await clickable(x));
          await page.waitForTimeout(1200);
        } else if (verb === "press") {
          await page.keyboard.press(x ?? "Enter");
          await page.waitForTimeout(1200);
        } else if (verb === "goto") await open(x);
        else if (verb === "wait") await page.waitForTimeout(Number(x ?? 1000));
        // Visual QA steps (added by X7 Sana): capture states that a fresh `screenshot` reload would lose.
        else if (verb === "shot" || verb === "full") await page.screenshot({ path: x, fullPage: verb === "full" });
        else if (verb === "hover") await (await clickable(x)).hover();
        // upload::<file input label>::<path>|<path>  (added by X3 Gopal): attach local files to a file field.
        else if (verb === "upload") await page.getByLabel(x).first().setInputFiles(y ? y.split("|") : []);
        // clicknth::<button name>::<n>  (added by X3 Gopal): click the n-th (1-based) visible button with that exact name.
        else if (verb === "clicknth") {
          await press(page.getByRole("button", { name: x, exact: true }).filter({ visible: true }).nth(Number(y ?? 1) - 1));
          await page.waitForTimeout(1200);
        }
        else if (verb === "tab") for (let i = 0; i < Number(x ?? 1); i++) await page.keyboard.press("Tab");
        else if (verb === "scrollto") await page.evaluate((yy) => window.scrollTo(0, yy), Number(x ?? 0));
        else if (verb === "scrolltext") await page.getByText(x, { exact: false }).first().scrollIntoViewIfNeeded();
        else throw new Error(`unknown step "${verb}" (use fill, select, click, press, goto, wait, shot, full, hover, tab, scrollto, scrolltext)`);
      }
      await page.waitForTimeout(1500);
      break;
    }
    case "screenshot":
      await page.screenshot({ path: params[0] ?? path.join(profile, "screen.png"), fullPage: flags.has("--full") });
      note = `Screenshot saved: ${params[0] ?? path.join(profile, "screen.png")}`;
      break;
    default:
      throw new Error(`unknown command "${command}"`);
  }
  if (flags.has("--offline")) note += " (You were offline for this action.)";
} catch (e) {
  note = `ACTION FAILED: ${e.message.split("\n")[0]}`;
}

// Let the page settle, then describe it the way a person would see it.
await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(600);
const screen = await page.evaluate(() => {
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
  };
  const name = (el) => (el.getAttribute("aria-label") || el.innerText || el.value || el.getAttribute("title") || "").replace(/\s+/g, " ").trim().slice(0, 80);
  const labelOf = (el) => {
    const l = (el.labels && el.labels[0] && el.labels[0].innerText) || el.getAttribute("aria-label") || el.getAttribute("placeholder") || el.name || "";
    return l.replace(/\s+/g, " ").trim().slice(0, 80);
  };
  const main = document.querySelector("main:not([hidden])") || document.body;
  return {
    url: location.pathname + location.search,
    title: document.title,
    lang: document.documentElement.dataset.lang || "en",
    messages: [...document.querySelectorAll("[role=alert], [role=status]")].filter(visible).map((e) => e.innerText.trim()).filter(Boolean).slice(0, 6),
    headings: [...main.querySelectorAll("h1, h2, h3")].filter(visible).map((h) => `${h.tagName}: ${h.innerText.replace(/\s+/g, " ").trim()}`).slice(0, 25),
    text: main.innerText.replace(/\n{2,}/g, "\n").trim().slice(0, 3500),
    buttons: [...new Set([...document.querySelectorAll("button, [role=button]")].filter(visible).map(name).filter(Boolean))].slice(0, 45),
    links: [...new Set([...main.querySelectorAll("a[href]")].filter(visible).map((a) => `${name(a)} → ${a.getAttribute("href")}`))].slice(0, 45),
    fields: [...document.querySelectorAll("input:not([type=hidden]), textarea, select")]
      .filter(visible)
      .map((f) => {
        const base = `${labelOf(f)} [${f.tagName === "SELECT" ? "choose" : f.type || "text"}]`;
        if (f.tagName === "SELECT") return `${base} = "${f.selectedOptions[0]?.text ?? ""}"; options: ${[...f.options].map((o) => o.text).slice(0, 25).join(" | ")}`;
        if (f.type === "radio" || f.type === "checkbox") return `${base} ${f.checked ? "(selected)" : ""}`;
        return `${base} = "${(f.value || "").slice(0, 60)}"`;
      })
      .slice(0, 25),
  };
});
saved.url = screen.url;
saved.cookies = await ctx.cookies(BASE); // only the app's own cookies
fs.writeFileSync(state, JSON.stringify(saved));
await ctx.close();

const out = [
  note && `>> ${note}`,
  `PAGE ${screen.url}  —  ${screen.title}  [language: ${screen.lang}]`,
  screen.messages.length && `MESSAGES: ${screen.messages.join(" | ")}`,
  problems.length && `PROBLEMS SEEN: ${problems.join(" | ")}`,
  `HEADINGS:\n  ${screen.headings.join("\n  ")}`,
  `TEXT:\n${screen.text}`,
  `BUTTONS: ${screen.buttons.join(" | ")}`,
  `LINKS:\n  ${screen.links.join("\n  ")}`,
  screen.fields.length && `FIELDS:\n  ${screen.fields.join("\n  ")}`,
]
  .filter(Boolean)
  .join("\n");
console.log(out);
