/**
 * Alternative looks for the Universe network. "e-universe" (the glowing cyan web) is drawn by
 * universe-graph.tsx itself and is never changed here; these are drawn instead of it when chosen.
 * They share the same layout, zoom, focus and labels rules, so only the picture changes.
 */
import type { UniverseNodeKind } from "@/core/universe";

export const LOOKS = ["e-universe", "prism", "synapse", "bubbles"] as const;
export type UniverseLook = (typeof LOOKS)[number];
export const LOOK_NAMES: Record<UniverseLook, string> = {
  "e-universe": "E-universe",
  prism: "Prism",
  synapse: "Synapse",
  bubbles: "Bubbles",
};
export const isLook = (v: unknown): v is UniverseLook => typeof v === "string" && (LOOKS as readonly string[]).includes(v);

/** Background for each alternative look: base colour and soft colour clouds [x, y, radius, rgb]. */
export const LOOK_BACKGROUNDS: Record<Exclude<UniverseLook, "e-universe">, { background: string; nebula: [number, number, number, string][] }> = {
  prism: {
    background: "#000000",
    nebula: [
      [0.15, 0.2, 0.45, "124, 92, 255"],
      [0.85, 0.15, 0.4, "224, 59, 139"],
      [0.78, 0.85, 0.45, "20, 184, 166"],
      [0.15, 0.85, 0.38, "239, 87, 43"],
    ],
  },
  synapse: {
    background: "#05010d",
    nebula: [
      [0.3, 0.3, 0.5, "126, 34, 206"],
      [0.75, 0.7, 0.5, "219, 39, 119"],
      [0.5, 0.5, 0.25, "99, 102, 241"],
    ],
  },
  bubbles: {
    background: "#0b1020",
    nebula: [
      [0.2, 0.25, 0.5, "56, 189, 248"],
      [0.8, 0.75, 0.5, "167, 139, 250"],
    ],
  },
};

/** Vivid hues for Prism (rgb), and soft ones for Bubbles. Picked per tag from its name. */
const VIVID = ["255, 106, 61", "255, 196, 0", "52, 211, 153", "56, 189, 248", "167, 139, 250", "244, 114, 182", "45, 212, 191", "251, 146, 60"];
const PASTEL = ["253, 186, 116", "253, 230, 138", "134, 239, 172", "125, 211, 252", "196, 181, 253", "249, 168, 212", "153, 246, 228", "254, 202, 202"];

function hash(text: string) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return h;
}

export type LookNode = {
  id: string;
  kind: UniverseNodeKind;
  label: string;
  x?: number;
  y?: number;
  r: number;
  degree: number;
  neighbours: Set<string>;
};
/** d3 replaces the ids with the node objects once the layout starts; drawing only happens after that. */
export type LookLink = { source: LookNode | string | number; target: LookNode | string | number };

/** Each node's colour: tags by name; others take the colour of a tag they belong to. */
export function nodeColours(nodes: LookNode[], look: UniverseLook): Map<string, string> {
  const list = look === "bubbles" ? PASTEL : VIVID;
  const colours = new Map<string, string>();
  for (const n of nodes) if (n.kind === "tag") colours.set(n.id, list[hash(n.label) % list.length]);
  for (const n of nodes) {
    if (n.kind === "tag") continue;
    const tag = [...n.neighbours].find((id) => colours.has(id) && id.startsWith("tag:"));
    colours.set(n.id, tag ? colours.get(tag)! : n.kind === "clan" ? "196, 181, 253" : "226, 232, 240");
  }
  return colours;
}

/** A gentle bow, so links read as curves: the control point sits off the middle of the line. */
function bow(sx: number, sy: number, tx: number, ty: number, amount: number) {
  const mx = (sx + tx) / 2;
  const my = (sy + ty) / 2;
  const dx = tx - sx;
  const dy = ty - sy;
  return { cx: mx - dy * amount, cy: my + dx * amount };
}

/** Point on a quadratic curve at t. */
function onCurve(sx: number, sy: number, cx: number, cy: number, tx: number, ty: number, t: number) {
  const u = 1 - t;
  return { x: u * u * sx + 2 * u * t * cx + t * t * tx, y: u * u * sy + 2 * u * t * cy + t * t * ty };
}

/**
 * Draws nodes and links in world space (the caller has applied the zoom transform), then labels in
 * screen space. `time` is in seconds, for Synapse's moving pulses and breathing hubs.
 */
export function drawLook(
  ctx: CanvasRenderingContext2D,
  o: {
    look: Exclude<UniverseLook, "e-universe">;
    nodes: LookNode[];
    links: LookLink[];
    labelOrder: LookNode[];
    colours: Map<string, string>;
    focus: LookNode | null;
    view: { x: number; y: number; k: number };
    size: { w: number; h: number; dpr: number };
    time: number;
    showLabels: boolean;
    background: string;
    /** Screen position of an unturned view point (the map slowly rotates). */
    toScreen: (x: number, y: number) => { x: number; y: number };
  },
) {
  const { look, nodes, links, colours, focus, time } = o;
  const { x: vx, y: vy, k } = o.view;
  const inFocus = (n: LookNode) => !focus || n === focus || focus.neighbours.has(n.id);
  const ends = (l: LookLink) => [l.source as LookNode, l.target as LookNode] as const;
  const touchesFocus = (s: LookNode, t: LookNode) => !!focus && (s === focus || t === focus);

  /* ---- links */
  if (look === "prism") {
    ctx.globalCompositeOperation = "lighter";
    for (const l of links) {
      const [s, t] = ends(l);
      const lit = touchesFocus(s, t);
      if (focus && !lit) continue;
      const { cx, cy } = bow(s.x!, s.y!, t.x!, t.y!, 0.12);
      const g = ctx.createLinearGradient(s.x!, s.y!, t.x!, t.y!);
      const a = lit ? 0.95 : 0.5;
      g.addColorStop(0, `rgba(${colours.get(s.id)}, ${a})`);
      g.addColorStop(1, `rgba(${colours.get(t.id)}, ${a})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = Math.max(lit ? 3 : 2, (lit ? 3.6 : 2.4) / k);
      ctx.beginPath();
      ctx.moveTo(s.x!, s.y!);
      ctx.quadraticCurveTo(cx, cy, t.x!, t.y!);
      ctx.stroke();
    }
  } else if (look === "synapse") {
    ctx.globalCompositeOperation = "lighter";
    for (const l of links) {
      const [s, t] = ends(l);
      const lit = touchesFocus(s, t);
      const { cx, cy } = bow(s.x!, s.y!, t.x!, t.y!, 0.22);
      ctx.strokeStyle = lit ? "rgba(244, 114, 182, 0.9)" : `rgba(167, 139, 250, ${focus ? 0.06 : 0.32})`;
      ctx.lineWidth = Math.max(lit ? 2.6 : 1.8, (lit ? 3.2 : 2.2) / k);
      ctx.beginPath();
      ctx.moveTo(s.x!, s.y!);
      ctx.quadraticCurveTo(cx, cy, t.x!, t.y!);
      ctx.stroke();
      // A pulse of light travels each link; links of the focused node run faster and brighter.
      if (focus && !lit) continue;
      const speed = lit ? 0.6 : 0.25;
      const phase = (time * speed + (hash(s.id + t.id) % 100) / 100) % 1;
      const p = onCurve(s.x!, s.y!, cx, cy, t.x!, t.y!, phase);
      const r = Math.max(2.2, 3 / k);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3);
      g.addColorStop(0, lit ? "rgba(255, 228, 240, 1)" : "rgba(233, 213, 255, 0.9)");
      g.addColorStop(1, "rgba(233, 213, 255, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Bubbles: faint, thin, straight.
    ctx.globalCompositeOperation = "source-over";
    for (const l of links) {
      const [s, t] = ends(l);
      const lit = touchesFocus(s, t);
      ctx.strokeStyle = lit ? "rgba(255, 255, 255, 0.85)" : `rgba(203, 213, 225, ${focus ? 0.05 : 0.22})`;
      ctx.lineWidth = Math.max(lit ? 2 : 1.2, (lit ? 2.4 : 1.4) / k);
      ctx.beginPath();
      ctx.moveTo(s.x!, s.y!);
      ctx.lineTo(t.x!, t.y!);
      ctx.stroke();
    }
  }

  /* ---- nodes */
  ctx.globalCompositeOperation = look === "bubbles" ? "source-over" : "lighter";
  for (const n of nodes) {
    const rgb = colours.get(n.id) ?? "255, 255, 255";
    const alpha = inFocus(n) ? 1 : 0.15;
    const isFocus = n === focus;
    if (look === "prism") {
      const r = isFocus ? n.r * 1.5 : n.r;
      const g = ctx.createRadialGradient(n.x!, n.y!, 0, n.x!, n.y!, r * 4);
      g.addColorStop(0, `rgba(${rgb}, ${0.7 * alpha})`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(n.x!, n.y!, r * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(n.x!, n.y!, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 255, 255, ${0.9 * alpha})`;
      ctx.beginPath();
      ctx.arc(n.x!, n.y!, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (look === "synapse") {
      // Hollow rings; hubs breathe.
      const breathe = n.kind === "tag" ? 1 + Math.sin(time * 2 + (hash(n.id) % 10)) * 0.12 : 1;
      const r = (isFocus ? n.r * 1.5 : n.r) * breathe;
      const g = ctx.createRadialGradient(n.x!, n.y!, 0, n.x!, n.y!, r * 3.5);
      g.addColorStop(0, `rgba(217, 70, 239, ${0.45 * alpha})`);
      g.addColorStop(1, "rgba(217, 70, 239, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(n.x!, n.y!, r * 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = n.kind === "tag" ? `rgba(244, 114, 182, ${alpha})` : `rgba(196, 181, 253, ${alpha})`;
      ctx.lineWidth = Math.max(1.6, (n.kind === "tag" ? 2.6 : 1.8) / k);
      ctx.beginPath();
      ctx.arc(n.x!, n.y!, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(255, 240, 250, ${alpha})`;
      ctx.beginPath();
      ctx.arc(n.x!, n.y!, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Bubbles: tags are big soft discs; everything else is a small dot.
      if (n.kind === "tag") {
        const r = (n.r * 2.4 + 6) * (isFocus ? 1.15 : 1);
        ctx.fillStyle = `rgba(${rgb}, ${0.22 * alpha})`;
        ctx.beginPath();
        ctx.arc(n.x!, n.y!, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(${rgb}, ${0.85 * alpha})`;
        ctx.lineWidth = Math.max(1.5, 2 / k);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(n.x!, n.y!, (isFocus ? 1.6 : 1) * Math.max(3, n.r * 0.8), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;

  /* ---- labels, in screen space */
  if (!o.showLabels) return;
  const { w, h, dpr } = o.size;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  const placed: { x0: number; y0: number; x1: number; y1: number }[] = [];
  const budget = focus ? 80 : Math.round(25 + 45 * Math.min(1, Math.max(0, k - 0.6)));
  let drawn = 0;
  for (const n of o.labelOrder) {
    if (drawn >= budget) break;
    const related = !!focus && inFocus(n);
    if (focus && !related) continue;
    const isHub = n.kind === "tag" || n.kind === "clan";
    if (!focus && !isHub && n.degree < (k > 2 ? 1 : k > 1.2 ? 2 : 4)) continue;
    const strong = n === focus || isHub;
    const px = strong ? 15 : 13;
    ctx.font = `${strong ? 700 : 500} ${px}px ui-sans-serif, system-ui, "Segoe UI", sans-serif`;
    const text = n.label.length > (n === focus ? 64 : 28) ? `${n.label.slice(0, n === focus ? 63 : 27)}…` : n.label;
    const width = ctx.measureText(text).width;
    const centred = look === "bubbles" && n.kind === "tag";
    const at = o.toScreen(n.x! * k + vx, n.y! * k + vy);
    const sx = centred ? at.x - width / 2 : at.x + n.r * k + 7;
    const sy = at.y;
    const box = { x0: sx - 3, y0: sy - px / 2 - 2, x1: sx + width + 3, y1: sy + px / 2 + 2 };
    if (box.x1 < 0 || box.x0 > w || box.y1 < 0 || box.y0 > h) continue;
    if (n !== focus && placed.some((b) => box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0)) continue;
    placed.push(box);
    drawn++;
    const rgb = colours.get(n.id) ?? "255, 255, 255";
    const fill =
      look === "prism" && strong ? `rgb(${rgb})` : look === "synapse" && n.kind === "tag" ? "#fbcfe8" : strong ? "#ffffff" : "#cbd5e1";
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = o.background;
    ctx.strokeText(text, sx, sy);
    ctx.fillStyle = fill;
    ctx.fillText(text, sx, sy);
  }
}
