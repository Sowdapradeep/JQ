#!/usr/bin/env node
/**
 * Builds .data/qa-videos/index.html: every recorded QA session, newest day first, playable in a browser.
 *   node qa/gallery.mjs
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1")), "..");
const DIR = path.join(ROOT, ".data", "qa-videos");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const days = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((d) => fs.statSync(path.join(DIR, d)).isDirectory()).sort().reverse() : [];
const sections = days.map((day) => {
  const meta = fs.existsSync(path.join(DIR, day, "clips.json")) ? JSON.parse(fs.readFileSync(path.join(DIR, day, "clips.json"), "utf8")) : [];
  const byFile = new Map(meta.map((m) => [m.file, m]));
  const files = fs.readdirSync(path.join(DIR, day)).filter((f) => f.endsWith(".webm")).sort();
  const cards = files.map((f) => {
    const m = byFile.get(f) ?? { who: "", label: f.replace(/^\d+-|\.webm$/g, "").replace(/-/g, " "), result: "" };
    const pulse = f.includes("PULSE");
    return `<figure class="${pulse ? "pulse" : ""}">
  <video src="${esc(day)}/${esc(f)}" controls preload="metadata" muted></video>
  <figcaption><strong>${esc(m.who || (pulse ? "Live Pulse page" : ""))}</strong> ${esc(m.label)}<br><span>${esc(m.result ?? "")}</span></figcaption>
</figure>`;
  });
  return `<section><h2>${esc(day.replace("day-", "Day "))}</h2><div class="grid">${cards.join("\n")}</div></section>`;
});

fs.mkdirSync(DIR, { recursive: true });
fs.writeFileSync(
  path.join(DIR, "index.html"),
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Connectify — QA sessions</title>
<style>
body{margin:0;padding:32px;background:#121110;color:#f4efe9;font-family:system-ui,sans-serif}
h1{margin:0 0 6px}p.sub{margin:0 0 28px;color:#b8b2aa}
h2{margin:32px 0 12px;font-size:20px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(420px,1fr));gap:20px}
figure{margin:0;background:#1d1b19;border-radius:16px;overflow:hidden;border:1px solid #2c2926}
figure.pulse{grid-column:1/-1;border-color:#7c5cff}
video{width:100%;display:block;background:#000}
figcaption{padding:12px 14px;font-size:14px;line-height:1.45}figcaption span{color:#b8b2aa}
</style></head><body>
<h1>Connectify — what the community did</h1>
<p class="sub">Real browser sessions of the QA personas using the app. The purple ones are the live Pulse page recorded while everyone worked.</p>
${sections.join("\n") || "<p>No recordings yet.</p>"}
</body></html>`,
);
console.log(path.join(DIR, "index.html"));
