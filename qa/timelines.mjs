#!/usr/bin/env node
/**
 * The PA's post timelines: finds problems through the public pages (like any visitor) and prints
 * each one's Timeline section as Markdown.
 *   node qa/timelines.mjs [--since "2026-11-29T22:00:00+05:30"] [--out file.md]
 * Only problems with at least one timeline entry at or after --since are printed.
 */
import fs from "node:fs";

const BASE = process.env.QA_BASE ?? "http://localhost:3400";
const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const since = arg("--since") ? new Date(arg("--since")) : null;
const out = arg("--out");

const get = async (path) => {
  for (let i = 0; ; i++) {
    try {
      return await (await fetch(BASE + path, { headers: { "user-agent": "connectify-qa-pa" } })).text();
    } catch (e) {
      if (i >= 4) throw e;
      await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
    }
  }
};
const ids = new Set();
const grab = (html) => {
  for (const m of html.matchAll(/\/problems\/([0-9a-f-]{36})/g)) ids.add(m[1]);
};

// Problems the persona agents mentioned in their reports (--reports <dir>).
if (arg("--reports")) {
  for (const f of fs.readdirSync(arg("--reports"))) if (f.endsWith(".md")) grab(fs.readFileSync(`${arg("--reports")}/${f}`, "utf8"));
}
const feed = JSON.parse(await get("/pulse/feed"));
for (const e of feed.events ?? []) grab(e.href ?? "");
for (const page of ["/", "/trending", "/validated"]) {
  let path = page;
  for (let n = 0; n < 8 && path; n++) {
    const html = await get(path);
    grab(html);
    const next = html.match(/href="([^"]*\?(?:[^"]*&amp;)?cursor=[^"]+)"/);
    path = next ? next[1].replace(/&amp;/g, "&") : null;
  }
}

const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const posts = [];
for (const id of ids) {
  const html = await get(`/problems/${id}`);
  const title = decode((html.match(/<title>([^<]*)/)?.[1] ?? id).replace(/ · Connectify$/, ""));
  const list = html.match(/aria-label="Timeline"[\s\S]*?<\/ol>/)?.[0];
  if (!list) continue;
  const entries = [...list.matchAll(/<p[^>]*>([\s\S]*?)<\/p>\s*<time dateTime="([^"]+)"[^>]*>([\s\S]*?)<\/time>/g)].map((m) => ({
    text: decode(m[1].replace(/<[^>]+>/g, "")),
    at: new Date(m[2]),
    shown: decode(m[3].replace(/<[^>]+>/g, "")),
  }));
  if (!entries.length) continue;
  if (since && !entries.some((e) => e.at >= since)) continue;
  posts.push({ id, title, entries, last: Math.max(...entries.map((e) => e.at.getTime())) });
}
posts.sort((a, b) => b.last - a.last);

const md = [
  `# Post timelines${since ? ` — activity since ${since.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}` : ""}`,
  "",
  `${posts.length} posts. Newest activity first. ★ = Validated or Solved.`,
  "",
  ...posts.flatMap((p) => [
    `## ${p.title}`,
    `${BASE}/problems/${p.id}`,
    "",
    "| When (IST) | What happened |",
    "|---|---|",
    ...p.entries.map((e) => `| ${e.shown} | ${/^(Validated|Solved)/.test(e.text) ? "★ " : ""}${e.text.replace(/\|/g, "/")}${since && e.at >= since ? " *(new)*" : ""} |`),
    "",
  ]),
].join("\n");
if (out) fs.writeFileSync(out, md);
console.log(out ? `${posts.length} posts → ${out}` : md);
