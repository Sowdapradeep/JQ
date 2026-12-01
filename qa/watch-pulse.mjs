#!/usr/bin/env node
/**
 * Records the live Pulse page while the persona agents work, in clips of a few minutes each,
 * into .data/qa-videos/<day>/NN-PULSE.webm. Stops after --minutes.
 *   node qa/watch-pulse.mjs --day day-05 --minutes 50 [--clip 5]
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("@playwright/test");
const BASE = process.env.QA_BASE ?? "http://localhost:3400";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1")), "..");
const arg = (n, d) => {
  const i = process.argv.indexOf(n);
  return i > 0 ? process.argv[i + 1] : d;
};
const day = arg("--day", "day-05");
const minutes = Number(arg("--minutes", 50));
const clip = Number(arg("--clip", 5));
const dir = path.join(ROOT, ".data", "qa-videos", day);
fs.mkdirSync(dir, { recursive: true });
const metaFile = path.join(dir, "clips.json");
const meta = fs.existsSync(metaFile) ? JSON.parse(fs.readFileSync(metaFile, "utf8")) : [];

const end = Date.now() + minutes * 60_000;
const browser = await chromium.launch({ channel: "msedge" }).catch(() => chromium.launch());
let n = fs.readdirSync(dir).filter((f) => f.endsWith(".webm")).length;
while (Date.now() < end) {
  const started = new Date();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, recordVideo: { dir, size: { width: 1280, height: 860 } } });
  const page = await ctx.newPage();
  try {
    await page.goto(`${BASE}/pulse`, { timeout: 120_000 });
    const stop = Math.min(end, Date.now() + clip * 60_000);
    while (Date.now() < stop) {
      await page.waitForTimeout(20_000);
      await page.mouse.wheel(0, 500);
      await page.waitForTimeout(8_000);
      await page.mouse.wheel(0, -500);
    }
  } catch (e) {
    console.log(`clip failed: ${e.message.split("\n")[0]}`);
  }
  const video = page.video();
  await ctx.close();
  if (video) {
    const file = `${String(++n).padStart(2, "0")}-PULSE.webm`;
    await video.saveAs(path.join(dir, file)).catch(() => {});
    await video.delete().catch(() => {});
    const at = started.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });
    meta.push({ file, who: "Live Pulse page", label: `from ${at} IST`, result: "What the community did while the persona agents worked" });
    fs.writeFileSync(metaFile, JSON.stringify(meta, null, 2));
    console.log(`saved ${file}`);
  }
}
await browser.close();
