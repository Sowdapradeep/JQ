"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { drawLook, LOOK_BACKGROUNDS, nodeColours, type UniverseLook } from "./graph-looks";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";
import { ArrowUpRightIcon, MaximizeIcon, MinusIcon, PlusIcon, SearchIcon, XIcon } from "lucide-react";
import type { UniverseGraph, UniverseNode, UniverseNodeKind } from "@/core/universe";
import { cn } from "@/ui/cn";

type SimNode = UniverseNode & SimulationNodeDatum & { r: number; neighbours: Set<string> };
type SimLink = SimulationLinkDatum<SimNode> & { kind: string };
type View = { x: number; y: number; k: number };

const KINDS: UniverseNodeKind[] = ["tag", "problem", "clan", "person"];
const KIND_NAME: Record<UniverseNodeKind, string> = { tag: "Tags", problem: "Problems", person: "People", clan: "Clans" };

/** Canvas palettes. Dark: glowing cyan web on deep space. Light: ink-blue network on paper. */
type Palette = {
  background: string;
  vignette: string;
  edge: string;
  edgeAlpha: number;
  edgeFocusAlpha: number;
  blend: GlobalCompositeOperation;
  glowStrength: number;
  core: Record<UniverseNodeKind, string>;
  glow: Record<UniverseNodeKind, string>;
  labelStrong: string;
  labelWeak: string;
  ring: string;
  /** Soft colour clouds painted behind everything: [x, y, radius] as fractions of the view, and an rgb colour. */
  nebula: [number, number, number, string][];
};

const PALETTES: Record<"dark" | "light", Palette> = {
  dark: {
    background: "#020307",
    vignette: "rgba(14, 116, 144, 0.14)",
    edge: "186, 230, 253",
    edgeAlpha: 0.30,
    edgeFocusAlpha: 0.85,
    blend: "lighter",
    glowStrength: 0.92,
    core: { tag: "#f0fcff", problem: "#7dd3fc", person: "#818cf8", clan: "#bae6fd" },
    glow: { tag: "165, 243, 252", problem: "34, 211, 238", person: "96, 165, 250", clan: "56, 189, 248" },
    labelStrong: "rgba(240, 249, 255, 0.94)",
    labelWeak: "rgba(186, 230, 253, 0.72)",
    ring: "rgba(224, 242, 254, 0.95)",
    nebula: [
      [0.5, 0.48, 0.48, "14, 165, 233"],
      [0.48, 0.5, 0.24, "56, 189, 248"],
    ],
  },
  light: {
    background: "#f7f9fc",
    vignette: "rgba(99, 102, 241, 0.06)",
    edge: "70, 90, 150",
    edgeAlpha: 0.16,
    edgeFocusAlpha: 0.7,
    blend: "source-over",
    glowStrength: 0.35,
    core: { tag: "#312e81", problem: "#0e7490", person: "#4f46e5", clan: "#9333ea" },
    glow: { tag: "99, 102, 241", problem: "6, 182, 212", person: "99, 102, 241", clan: "168, 85, 247" },
    labelStrong: "#1e1b4b",
    labelWeak: "#475569",
    ring: "rgba(30, 27, 75, 0.9)",
    nebula: [],
  },
};

/* The app toggles dark mode with a class on <html>; follow it live. */
function subscribeTheme(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
}
const isDarkNow = () => document.documentElement.classList.contains("dark");
function useIsDark() {
  return useSyncExternalStore(subscribeTheme, isDarkNow, () => false);
}

function radiusOf(kind: UniverseNodeKind, degree: number) {
  const base = kind === "tag" ? 5 : kind === "clan" ? 5 : kind === "problem" ? 3.8 : 3;
  return base + Math.sqrt(degree) * (kind === "tag" ? 2.2 : 1.3);
}

function truncate(text: string, max = 30) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** Soft round glow, rendered once per colour and stamped for every node. */
function makeGlowSprite(rgb: string) {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, `rgba(${rgb}, 0.9)`);
  grad.addColorStop(0.18, `rgba(${rgb}, 0.45)`);
  grad.addColorStop(0.5, `rgba(${rgb}, 0.08)`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

export function UniverseGraphView({
  graph,
  variant = "full",
  alwaysDark = false,
  look = "e-universe",
  className,
}: {
  graph: UniverseGraph;
  /**
   * "full": the /universe page. "embed": a preview that never hijacks page scrolling.
   * "backdrop": decorative and always dark, with no controls, behind a hero headline.
   */
  variant?: "full" | "embed" | "backdrop";
  /** Draw the dark palette even when the site is in light mode (the /universe page). */
  alwaysDark?: boolean;
  /** How the network is drawn. "e-universe" is the original glowing cyan web. */
  look?: UniverseLook;
  className?: string;
}) {
  const router = useRouter();
  const isDark = useIsDark();
  const backdrop = variant === "backdrop";
  const palette = PALETTES[isDark || backdrop || alwaysDark ? "dark" : "light"];

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<Simulation<SimNode, SimLink> | null>(null);
  const viewRef = useRef<View>({ x: 0, y: 0, k: 1 });
  const sizeRef = useRef({ w: 0, h: 0 });
  const hoverRef = useRef<SimNode | null>(null);
  const selectedRef = useRef<SimNode | null>(null);
  const frameRef = useRef(0);
  /** The slow spin of the whole galaxy, in radians (home backdrop and the /universe page). */
  const angleRef = useRef(0);
  /** True while a node or the map is being dragged: the spin waits. */
  const draggingRef = useRef(false);
  /** Turns a point around the canvas centre by `sign` × the current angle. */
  const turn = useCallback((x: number, y: number, sign: 1 | -1) => {
    const a = angleRef.current * sign;
    if (!a) return { x, y };
    const { w, h } = sizeRef.current;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const dx = x - w / 2;
    const dy = y - h / 2;
    return { x: w / 2 + dx * cos - dy * sin, y: h / 2 + dx * sin + dy * cos };
  }, []);
  const spritesRef = useRef(new Map<string, HTMLCanvasElement>());
  const bgCacheRef = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null);

  const [hovered, setHovered] = useState<SimNode | null>(null);
  const [selected, setSelected] = useState<SimNode | null>(null);
  const [query, setQuery] = useState("");
  // People are the most numerous and least informative at a glance: start with them hidden.
  const [hiddenKinds, setHiddenKinds] = useState<Set<UniverseNodeKind>>(() => new Set(variant === "backdrop" ? [] : ["person"]));

  const counts = useMemo(() => {
    const c: Record<UniverseNodeKind, number> = { problem: 0, tag: 0, person: 0, clan: 0 };
    for (const n of graph.nodes) c[n.kind]++;
    return c;
  }, [graph]);

  // Copy the visible part of the graph into mutable simulation objects (d3 writes x/y onto them).
  const { nodes, links } = useMemo(() => {
    const visible = graph.nodes.filter((n) => !hiddenKinds.has(n.kind));
    const ids = new Set(visible.map((n) => n.id));
    const visibleLinks = graph.links.filter((l) => ids.has(l.source) && ids.has(l.target));
    const degree = new Map<string, number>();
    for (const l of visibleLinks) {
      degree.set(l.source, (degree.get(l.source) ?? 0) + 1);
      degree.set(l.target, (degree.get(l.target) ?? 0) + 1);
    }
    const nodes: SimNode[] = visible.map((n) => {
      const d = degree.get(n.id) ?? 0;
      return { ...n, degree: d, r: radiusOf(n.kind, d), neighbours: new Set<string>() };
    });
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const links: SimLink[] = visibleLinks.map((l) => {
      byId.get(l.source)!.neighbours.add(l.target);
      byId.get(l.target)!.neighbours.add(l.source);
      return { source: l.source, target: l.target, kind: l.kind };
    });
    return { nodes, links };
  }, [graph, hiddenKinds]);

  const colours = useMemo(() => nodeColours(nodes, look), [nodes, look]);

  /** Label priority: hubs (tags, Clans) first, then by how connected a node is. */
  const labelOrder = useMemo(
    () =>
      [...nodes].sort(
        (a, b) =>
          Number(b.kind === "tag" || b.kind === "clan") - Number(a.kind === "tag" || a.kind === "clan") ||
          b.degree - a.degree,
      ),
    [nodes],
  );

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return nodes
      .filter((n) => n.label.toLowerCase().includes(q))
      .sort((a, b) => b.degree - a.degree)
      .slice(0, 8);
  }, [nodes, query]);

  /* ----------------------------------------------------------------------- drawing */

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const { w, h } = sizeRef.current;
    const dpr = window.devicePixelRatio || 1;
    const { x: vx, y: vy, k } = viewRef.current;
    // Other looks keep everything else and swap only the backdrop colours.
    const p = look === "e-universe" || backdrop ? palette : { ...palette, ...LOOK_BACKGROUNDS[look] };
    const dark = p.blend === "lighter";
    const sprite = (kind: UniverseNodeKind) => {
      const key = p.glow[kind];
      let s = spritesRef.current.get(key);
      if (!s) spritesRef.current.set(key, (s = makeGlowSprite(key)));
      return s;
    };

    const focus = selectedRef.current ?? hoverRef.current;
    const inFocus = (n: SimNode) => !focus || n === focus || focus.neighbours.has(n.id);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    const bgKey = `${w}x${h}x${dpr}:${p.background}:${p.vignette}:${look}:${backdrop ? 1 : 0}`;
    let bg = bgCacheRef.current;
    if (!bg || bg.key !== bgKey) {
      const off = document.createElement("canvas");
      off.width = Math.max(1, Math.round(w * dpr));
      off.height = Math.max(1, Math.round(h * dpr));
      const bctx = off.getContext("2d")!;
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bctx.fillStyle = p.background;
      bctx.fillRect(0, 0, w, h);
      for (const [nx, ny, nr, rgb] of p.nebula) {
        const r = Math.max(w, h) * nr;
        const cloud = bctx.createRadialGradient(w * nx, h * ny, 0, w * nx, h * ny, r);
        cloud.addColorStop(0, `rgba(${rgb}, 0.28)`);
        cloud.addColorStop(0.45, `rgba(${rgb}, 0.1)`);
        cloud.addColorStop(1, `rgba(${rgb}, 0)`);
        bctx.fillStyle = cloud;
        bctx.fillRect(0, 0, w, h);
      }
      const vignette = bctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.65);
      vignette.addColorStop(0, p.vignette);
      vignette.addColorStop(1, "rgba(0, 0, 0, 0)");
      bctx.fillStyle = vignette;
      bctx.fillRect(0, 0, w, h);
      bg = { key: bgKey, canvas: off };
      bgCacheRef.current = bg;
    }
    ctx.drawImage(bg.canvas, 0, 0, w, h);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (angleRef.current) {
      ctx.translate(w / 2, h / 2);
      ctx.rotate(angleRef.current);
      ctx.translate(-w / 2, -h / 2);
    }
    ctx.transform(k, 0, 0, k, vx, vy);

    if (look !== "e-universe" && !backdrop) {
      drawLook(ctx, {
        look,
        nodes,
        links,
        labelOrder,
        colours,
        focus,
        view: { x: vx, y: vy, k },
        size: { w, h, dpr },
        time: performance.now() / 1000,
        showLabels: true,
        background: p.background,
        toScreen: (x, y) => turn(x, y, 1),
      });
      return;
    }

    // Edges: fine optical-fiber cyan filaments with subtle bloom in dark mode so hubs ignite.
    ctx.globalCompositeOperation = p.blend;
    if (dark) {
      ctx.lineWidth = Math.max(2.0, 2.8 / k);
      ctx.strokeStyle = `rgba(56, 189, 248, ${focus ? 0.02 : 0.08})`;
      ctx.beginPath();
      for (const l of links) {
        const s = l.source as SimNode;
        const t = l.target as SimNode;
        if (focus && (s === focus || t === focus)) continue;
        ctx.moveTo(s.x!, s.y!);
        ctx.lineTo(t.x!, t.y!);
      }
      ctx.stroke();
    }
    ctx.lineWidth = Math.max(0.75, 1.05 / k);
    ctx.strokeStyle = `rgba(${p.edge}, ${focus ? p.edgeAlpha * 0.15 : p.edgeAlpha})`;
    ctx.beginPath();
    for (const l of links) {
      const s = l.source as SimNode;
      const t = l.target as SimNode;
      if (focus && (s === focus || t === focus)) continue;
      ctx.moveTo(s.x!, s.y!);
      ctx.lineTo(t.x!, t.y!);
    }
    ctx.stroke();
    if (focus) {
      ctx.strokeStyle = `rgba(${p.edge}, ${p.edgeFocusAlpha})`;
      ctx.lineWidth = Math.max(1.8, 2.4 / k);
      ctx.beginPath();
      for (const l of links) {
        const s = l.source as SimNode;
        const t = l.target as SimNode;
        if (s !== focus && t !== focus) continue;
        ctx.moveTo(s.x!, s.y!);
        ctx.lineTo(t.x!, t.y!);
      }
      ctx.stroke();
    }

    // Glow halos, crisp stars, and hot specular centers on hubs.
    for (const n of nodes) {
      const halo = n.r * (n.kind === "tag" ? 8.2 : n.kind === "clan" ? 6.5 : 4.8);
      ctx.globalAlpha = (inFocus(n) ? 1 : 0.03) * p.glowStrength * (n.kind === "tag" ? 1.2 : 0.9);
      ctx.drawImage(sprite(n.kind), n.x! - halo, n.y! - halo, halo * 2, halo * 2);
    }
    ctx.globalCompositeOperation = "source-over";
    for (const n of nodes) {
      ctx.globalAlpha = inFocus(n) ? 1 : 0.14;
      const r = n === focus ? n.r * 1.45 : n.r;
      ctx.fillStyle = p.core[n.kind];
      ctx.beginPath();
      ctx.arc(n.x!, n.y!, r, 0, Math.PI * 2);
      ctx.fill();
      if (dark && (n.kind === "tag" || n.degree >= 4)) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(n.x!, n.y!, r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      if (n === focus) {
        ctx.strokeStyle = p.ring;
        ctx.lineWidth = 1.6 / k;
        ctx.beginPath();
        ctx.arc(n.x!, n.y!, r + 3 / k, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Labels in screen space: dense crisp constellation labels with smart collision avoidance.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textBaseline = "middle";
    const placed: { x0: number; y0: number; x1: number; y1: number }[] = [];
    const budget = backdrop ? 0 : focus ? 120 : Math.round(95 + 115 * Math.min(1, Math.max(0, k - 0.45)));
    let drawn = 0;
    for (const n of labelOrder) {
      if (drawn >= budget) break;
      const related = !!focus && inFocus(n);
      if (focus && !related) continue;
      const isHub = n.kind === "tag" || n.kind === "clan";
      if (!focus && !isHub && (backdrop || n.degree < (k > 1.4 ? 1 : 2))) continue;
      const strong = n === focus || isHub;
      const fontPx = n === focus ? 13 : strong ? 11.5 : 9.5;
      ctx.font = `${strong ? 600 : 400} ${fontPx}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
      const text = truncate(n.label, n === focus ? 64 : strong ? 24 : 20);
      const at = turn(n.x! * k + vx, n.y! * k + vy, 1);
      const sx = at.x + n.r * k + 4;
      const sy = at.y;
      const width = ctx.measureText(text).width;
      const box = { x0: sx - 2, y0: sy - fontPx / 2 - 1, x1: sx + width + 2, y1: sy + fontPx / 2 + 1 };
      if (box.x1 < 0 || box.x0 > w || box.y1 < 0 || box.y0 > h) continue;
      if (n !== focus && placed.some((b) => box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0)) continue;
      placed.push(box);
      drawn++;
      ctx.globalAlpha = n === focus ? 1 : strong ? 0.92 : related ? 0.88 : 0.72;
      ctx.lineJoin = "round";
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = p.background;
      ctx.strokeText(text, sx, sy);
      ctx.fillStyle = strong ? p.labelStrong : p.labelWeak;
      ctx.fillText(text, sx, sy);
    }
    ctx.globalAlpha = 1;
  }, [backdrop, colours, labelOrder, links, look, nodes, palette, turn]);

  const requestDraw = useCallback(() => {
    if (frameRef.current) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0;
      draw();
    });
  }, [draw]);

  // Theme switched (or the graph changed): repaint with the new palette.
  useEffect(() => {
    requestDraw();
  }, [requestDraw]);

  const animateView = useCallback(
    (target: View, animate = true) => {
      const from = { ...viewRef.current };
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!animate || reduce) {
        viewRef.current = target;
        requestDraw();
        return;
      }
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / 450);
        const e = 1 - Math.pow(1 - t, 3);
        viewRef.current = {
          x: from.x + (target.x - from.x) * e,
          y: from.y + (target.y - from.y) * e,
          k: from.k + (target.k - from.k) * e,
        };
        draw();
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    [draw, requestDraw],
  );

  /** Zoom and centre so the whole network fits the canvas. */
  const fitView = useCallback(
    (animate = true) => {
      const { w, h } = sizeRef.current;
      if (!nodes.length || !w) return;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const n of nodes) {
        minX = Math.min(minX, n.x!);
        minY = Math.min(minY, n.y!);
        maxX = Math.max(maxX, n.x! + 120); // room for the label to the right
        maxY = Math.max(maxY, n.y!);
      }
      if (variant === "backdrop") {
        // Cover the frame like a background video: the galaxy bleeds past the edges.
        const spanX = maxX - 120 - minX || 1;
        const k = Math.max(w / spanX, h / (maxY - minY || 1)) * 0.95;
        animateView({ k, x: w / 2 - ((minX + maxX - 120) / 2) * k, y: h / 2 - ((minY + maxY) / 2) * k }, animate);
        return;
      }
      const pad = Math.min(56, w * 0.05);
      const area = { top: 0, height: h };
      const k = Math.min(
        2,
        Math.max(0.1, Math.min((w - pad * 2) / (maxX - minX || 1), (area.height - pad * 2) / (maxY - minY || 1))),
      );
      animateView(
        { k, x: w / 2 - ((minX + maxX) / 2) * k, y: area.top + area.height / 2 - ((minY + maxY) / 2) * k },
        animate,
      );
    },
    [nodes, animateView, variant],
  );

  const zoomBy = useCallback(
    (factor: number) => {
      const { w, h } = sizeRef.current;
      const v = viewRef.current;
      const k = Math.min(8, Math.max(0.1, v.k * factor));
      animateView({ k, x: w / 2 - ((w / 2 - v.x) / v.k) * k, y: h / 2 - ((h / 2 - v.y) / v.k) * k });
    },
    [animateView],
  );

  const focusNode = useCallback(
    (n: SimNode) => {
      selectedRef.current = n;
      setSelected(n);
      const { w, h } = sizeRef.current;
      const k = Math.max(viewRef.current.k, 1.6);
      animateView({ k, x: w / 2 - n.x! * k, y: h / 2 - n.y! * k });
    },
    [animateView],
  );

  const toggleKind = (kind: UniverseNodeKind) => {
    selectedRef.current = null;
    hoverRef.current = null;
    setSelected(null);
    setHovered(null);
    setHiddenKinds((prev) => {
      const next = new Set(prev);
      if (next.has(kind)) next.delete(kind);
      else next.add(kind);
      return next;
    });
  };

  /* ----------------------------------------------------------------------- simulation */

  useEffect(() => {
    // Generous spacing: strong repulsion, long links and a wide personal space around each node,
    // so clusters separate into readable groups instead of one tight ball.
    const sim = forceSimulation<SimNode, SimLink>(nodes)
      .force(
        "link",
        forceLink<SimNode, SimLink>(links)
          .id((d) => d.id)
          .distance((l) => {
            const kinds = [(l.source as SimNode).kind, (l.target as SimNode).kind];
            return kinds.includes("tag") ? 90 : kinds.includes("clan") ? 80 : 60;
          })
          .strength((l) => 0.7 / Math.min((l.source as SimNode).degree, (l.target as SimNode).degree)),
      )
      .force("charge", forceManyBody<SimNode>().strength((d) => -110 - d.degree * 18).distanceMax(1200))
      .force("collide", forceCollide<SimNode>((d) => d.r + 10).strength(0.9))
      .force("x", forceX(0).strength(0.022))
      .force("y", forceY(0).strength(0.024))
      .stop();

    // Settle the layout before the first paint, then let a gentle last part animate in.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sim.tick(reduce ? 400 : backdrop ? 180 : 260);
    simRef.current = sim;
    fitView(false);
    if (!reduce) sim.alpha(0.08).on("tick", requestDraw).restart();
    else requestDraw();
    return () => {
      sim.stop();
    };
  }, [nodes, links, fitView, requestDraw, backdrop]);

  // The galaxy turns slowly: behind the home hero, and on the /universe page in every look. On the
  // page it waits while something is hovered, selected or dragged, so nothing moves under the mouse.
  useEffect(() => {
    const wrap = wrapRef.current;
    const spins = backdrop || variant === "full";
    if (!spins || !wrap || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let last = 0;
    const spin = (now: number) => {
      const paused = !backdrop && (!!hoverRef.current || !!selectedRef.current || draggingRef.current);
      const dt = Math.min(50, now - (last || now));
      last = now;
      if (!paused) angleRef.current += dt * (backdrop ? 0.00004 : 0.00003);
      if (!paused || look === "synapse") draw(); // Synapse's pulses keep moving even while paused
      frame = requestAnimationFrame(spin);
    };
    // Only spend frames while the hero is visible on a visible tab.
    let inView = false;
    const sync = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (inView && document.visibilityState === "visible") {
        frame = requestAnimationFrame(spin);
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    io.observe(wrap);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      cancelAnimationFrame(frame);
    };
  }, [backdrop, variant, look, draw]);

  // Synapse without the spin (embedded preview): its pulses still need a frame loop.
  useEffect(() => {
    if (look !== "synapse" || backdrop || variant === "full" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const loop = () => {
      draw();
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [look, backdrop, variant, draw]);

  /* ----------------------------------------------------------------------- sizing */

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const resize = () => {
      const { width, height } = wrap.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const first = sizeRef.current.w === 0;
      sizeRef.current = { w: width, h: height };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      if (first) fitView(false);
      else requestDraw();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [fitView, requestDraw]);

  /* ----------------------------------------------------------------------- pointer input */

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const toWorld = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const v = viewRef.current;
      const p = turn(clientX - rect.left, clientY - rect.top, -1);
      return { x: (p.x - v.x) / v.k, y: (p.y - v.y) / v.k };
    };
    const hitTest = (clientX: number, clientY: number): SimNode | null => {
      const pt = toWorld(clientX, clientY);
      const slop = 6 / viewRef.current.k;
      let best: SimNode | null = null;
      let bestD = Infinity;
      for (const n of nodes) {
        const d = Math.hypot(n.x! - pt.x, n.y! - pt.y);
        if (d < n.r + slop && d < bestD) {
          best = n;
          bestD = d;
        }
      }
      return best;
    };

    let drag: { kind: "pan" | "node"; node?: SimNode; startX: number; startY: number; moved: boolean; vx: number; vy: number } | null = null;

    const onDown = (e: PointerEvent) => {
      const node = hitTest(e.clientX, e.clientY);
      canvas.setPointerCapture(e.pointerId);
      const v = viewRef.current;
      drag = { kind: node ? "node" : "pan", node: node ?? undefined, startX: e.clientX, startY: e.clientY, moved: false, vx: v.x, vy: v.y };
      draggingRef.current = true;
      if (node) {
        node.fx = node.x;
        node.fy = node.y;
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) {
        const node = hitTest(e.clientX, e.clientY);
        if (node !== hoverRef.current) {
          hoverRef.current = node;
          setHovered(node);
          canvas.style.cursor = node ? "pointer" : "grab";
          requestDraw();
        }
        return;
      }
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (Math.hypot(dx, dy) > 3) drag.moved = true;
      if (drag.kind === "pan") {
        canvas.style.cursor = "grabbing";
        // The map is turned, so turn the drag back before moving the view: it follows the hand.
        const a = -angleRef.current;
        const pdx = dx * Math.cos(a) - dy * Math.sin(a);
        const pdy = dx * Math.sin(a) + dy * Math.cos(a);
        viewRef.current = { ...viewRef.current, x: drag.vx + pdx, y: drag.vy + pdy };
        requestDraw();
      } else if (drag.node && drag.moved) {
        const pt = toWorld(e.clientX, e.clientY);
        drag.node.fx = pt.x;
        drag.node.fy = pt.y;
        simRef.current?.alphaTarget(0.12).restart();
      }
    };
    const onUp = (e: PointerEvent) => {
      if (!drag) return;
      const wasClick = !drag.moved;
      if (drag.node) {
        drag.node.fx = null;
        drag.node.fy = null;
        simRef.current?.alphaTarget(0);
      }
      canvas.style.cursor = "grab";
      draggingRef.current = false;
      if (wasClick && variant !== "backdrop") {
        const node = hitTest(e.clientX, e.clientY);
        if (!node) {
          selectedRef.current = null;
          setSelected(null);
          requestDraw();
        } else if (selectedRef.current === node && node.href) {
          router.push(node.href);
        } else {
          selectedRef.current = node;
          setSelected(node);
          requestDraw();
        }
      }
      drag = null;
    };
    const onLeave = () => {
      if (hoverRef.current) {
        hoverRef.current = null;
        setHovered(null);
        requestDraw();
      }
    };
    const onWheel = (e: WheelEvent) => {
      // In the home-page preview, plain scrolling must scroll the page; zoom needs Ctrl/⌘.
      if (variant !== "full" && !e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const { x: mx, y: my } = turn(e.clientX - rect.left, e.clientY - rect.top, -1);
      const v = viewRef.current;
      const k = Math.min(8, Math.max(0.1, v.k * Math.exp(-e.deltaY * 0.0015)));
      viewRef.current = { k, x: mx - ((mx - v.x) / v.k) * k, y: my - ((my - v.y) / v.k) * k };
      requestDraw();
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("wheel", onWheel);
    };
  }, [nodes, requestDraw, router, variant, turn]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && selectedRef.current) {
        selectedRef.current = null;
        setSelected(null);
        requestDraw();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [requestDraw]);

  /* ----------------------------------------------------------------------- overlay UI */

  const info = selected ?? hovered;
  const full = variant === "full";
  const problemLinks = graph.nodes.filter((n) => n.kind === "problem");
  const panel = "border border-border/70 bg-card/80 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-black/55";

  return (
    <div
      ref={wrapRef}
      className={cn("relative isolate overflow-hidden select-none", className)}
      style={{ background: palette.background }}
    >
      <canvas
        ref={canvasRef}
        className={cn("absolute inset-0 touch-none", backdrop ? "pointer-events-none" : "cursor-grab")}
        role="img"
        aria-hidden={backdrop || undefined}
        aria-label={backdrop ? undefined : `Network of ${counts.problem} problems connected through ${counts.tag} tags, ${counts.person} people and ${counts.clan} clans.`}
      />

      {/* Screen readers and keyboard users get the same problems as a plain list. The home-page
          preview skips it: the feed right below already lists them. */}
      {full && (
        <ul className="sr-only" aria-label="Problems in the universe">
          {problemLinks.map((n) => (
            <li key={n.id}>
              <Link href={n.href!}>{n.label}</Link>
            </li>
          ))}
        </ul>
      )}

      {!backdrop && (
        <>
      {graph.nodes.length === 0 && (
        <div className="absolute inset-0 grid place-items-center p-6 text-center">
          <div className="grid gap-3">
            <p className="text-lg font-medium">The universe is empty</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Every problem posted becomes a star here, linked to its tags, the people who face it and the Clans solving it.
            </p>
            <Link
              href="/problems/new"
              className="mx-auto mt-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Post the first problem
            </Link>
          </div>
        </div>
      )}

      {/* Top-left: title + counts */}
      <div className="pointer-events-none absolute top-4 left-4 grid gap-1 sm:top-5 sm:left-5">
        <p className="text-xs font-semibold tracking-[0.18em] text-primary uppercase dark:text-[#6fd6ff]">Problem Universe</p>
        <p className="font-mono text-[11px] text-muted-foreground">
          {counts.problem} problems · {counts.tag} tags · {counts.person} people · {counts.clan} clans
        </p>
      </div>

      {/* Top-right: search (full) or open link (embed) */}
      {full ? (
        <div className="absolute top-16 right-4 left-4 sm:top-5 sm:right-5 sm:left-auto sm:w-72">
          <div className={cn("flex h-9 items-center gap-2 rounded-lg px-3 focus-within:border-ring", panel)}>
            <SearchIcon className="size-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a problem, tag or person"
              aria-label="Find in the universe"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            {query && (
              <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="text-muted-foreground hover:text-foreground">
                <XIcon className="size-4" />
              </button>
            )}
          </div>
          {matches.length > 0 && (
            <ul className={cn("mt-1.5 overflow-hidden rounded-lg py-1", panel)}>
              {matches.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => {
                      focusNode(n);
                      setQuery("");
                    }}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-muted dark:hover:bg-white/10"
                  >
                    <span className="size-2 shrink-0 rounded-full" style={{ background: palette.core[n.kind] }} />
                    <span className="truncate">{n.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        graph.nodes.length > 0 && (
          <Link
            href="/universe"
            className={cn(
              "absolute top-4 right-4 inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium hover:bg-muted sm:top-5 sm:right-5 dark:hover:bg-white/10",
              panel,
            )}
          >
            Explore full screen <ArrowUpRightIcon className="size-3.5" />
          </Link>
        )
      )}

      {/* Bottom-left: legend doubles as filters */}
      {graph.nodes.length > 0 && (
        <div role="group" aria-label="Show or hide" className="absolute bottom-4 left-4 flex flex-wrap gap-1.5 sm:bottom-5 sm:left-5">
          {KINDS.map((kind) => {
            const on = !hiddenKinds.has(kind);
            return (
              <button
                key={kind}
                type="button"
                aria-pressed={on}
                onClick={() => toggleKind(kind)}
                className={cn(
                  "flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium transition-opacity",
                  panel,
                  !on && "opacity-50",
                )}
              >
                <span
                  className="size-2 rounded-full"
                  style={{ background: on ? palette.core[kind] : "transparent", border: `1.5px solid ${palette.core[kind]}` }}
                />
                {KIND_NAME[kind]}
                <span className="font-mono text-muted-foreground">{counts[kind]}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Bottom-right: zoom controls */}
      {graph.nodes.length > 0 && (
        <div className={cn("absolute right-4 bottom-4 flex overflow-hidden rounded-lg sm:right-5 sm:bottom-5", panel)}>
          <ControlButton label="Zoom in" onClick={() => zoomBy(1.4)}>
            <PlusIcon className="size-4" />
          </ControlButton>
          <ControlButton label="Zoom out" onClick={() => zoomBy(1 / 1.4)}>
            <MinusIcon className="size-4" />
          </ControlButton>
          <ControlButton label="Fit to screen" onClick={() => fitView()}>
            <MaximizeIcon className="size-4" />
          </ControlButton>
        </div>
      )}

      {/* Details for the hovered / selected node */}
      {info && (
        <div className={cn("absolute top-28 left-4 w-[min(20rem,calc(100%-2rem))] rounded-xl p-4 sm:top-20 sm:left-5", panel)}>
          <p className="flex items-center gap-2 text-[11px] font-semibold tracking-wider uppercase" style={{ color: palette.core[info.kind] }}>
            <span className="size-1.5 rounded-full" style={{ background: palette.core[info.kind] }} />
            {info.kind}
          </p>
          <p className="mt-1.5 text-[15px] leading-snug font-medium">{info.label}</p>
          <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">
            {info.kind === "problem"
              ? `${info.facingCount ?? 0} ${info.facingCount === 1 ? "person faces" : "people face"} this · ${info.degree} connections`
              : `${info.degree} connected ${info.degree === 1 ? "problem" : "problems"}`}
          </p>
          {selected === info && info.href && (
            <Link
              href={info.href}
              className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[13px] font-medium text-primary-foreground hover:bg-primary/90"
            >
              Open {info.kind} <ArrowUpRightIcon className="size-3.5" />
            </Link>
          )}
          {selected !== info && info.href && <p className="mt-2 text-[11px] text-muted-foreground">Click to select · click again to open</p>}
        </div>
      )}
        </>
      )}
    </div>
  );
}

function ControlButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-8 place-items-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground dark:hover:bg-white/10"
    >
      {children}
    </button>
  );
}
