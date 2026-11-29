"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { geoCentroid, geoDistance, geoGraticule10, geoOrthographic, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { feature } from "topojson-client";
import type { FeatureCollection, Geometry } from "geojson";
import type { GeometryCollection, Topology } from "topojson-specification";
import { ArrowUpRightIcon, MinusIcon, PlusIcon, XIcon } from "lucide-react";
import type { EarthProblem } from "@/core/universe";
import { cn } from "@/ui/cn";

type CountryShape = { id: string; geometry: GeoPermissibleObjects; centroid: [number, number] };
/** A located Problem, or an "everywhere" one orbiting the globe. */
type Marker = EarthProblem & { kind: "place" | "country" | "everywhere" };

const COLORS = {
  place: "255, 122, 69",
  country: "184, 160, 255",
  everywhere: "110, 231, 183",
  arc: "110, 215, 255",
};
const NEBULA: [number, number, number, string][] = [
  [0.15, 0.2, 0.45, "124, 92, 255"],
  [0.85, 0.15, 0.4, "224, 59, 139"],
  [0.78, 0.85, 0.45, "20, 184, 166"],
  [0.15, 0.85, 0.38, "239, 87, 43"],
];

const ORBIT = 1.2; // satellites circle at 1.2 × the globe's radius
const visible = (lng: number, lat: number, rotate: [number, number, number]) =>
  geoDistance([lng, lat], [-rotate[0], -rotate[1]]) < Math.PI / 2 - 0.02;

/**
 * The Earth view of the Problem Universe: an orthographic globe with real country shapes.
 * Problems in a city are pins; country-wide ones mark (and light up) their country; problems
 * that happen everywhere orbit the globe and connect to every country when focused. Problems
 * sharing a tag are joined by great-circle arcs. Drag to turn, scroll or use the buttons to zoom.
 */
export function EarthView({ problems, className }: { problems: EarthProblem[]; className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [countries, setCountries] = useState<CountryShape[] | null>(null);
  const rotateRef = useRef<[number, number, number]>([-78, -18, 0]); // start over South Asia
  const zoomRef = useRef(1);
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });
  const hoverRef = useRef<Marker | null>(null);
  const [selected, setSelected] = useState<Marker | null>(null);
  const selectedRef = useRef<Marker | null>(null);
  const draggingRef = useRef(false);
  const idleSinceRef = useRef(0);
  const frameRef = useRef(0);
  const screenRef = useRef<{ m: Marker; x: number; y: number; r: number }[]>([]);

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  // Country shapes load after first paint: the map file is ~100 KB.
  useEffect(() => {
    let alive = true;
    import("world-atlas/countries-110m.json").then((mod) => {
      const topo = (mod.default ?? mod) as unknown as Topology<{ countries: GeometryCollection }>;
      const fc = feature(topo, topo.objects.countries) as unknown as FeatureCollection<Geometry, { name: string }>;
      if (!alive) return;
      setCountries(
        fc.features.map((f) => ({ id: String(f.id ?? ""), geometry: f as GeoPermissibleObjects, centroid: geoCentroid(f) as [number, number] })),
      );
    });
    return () => {
      alive = false;
    };
  }, []);

  const markers = useMemo<Marker[]>(
    () =>
      problems.map((p) => ({
        ...p,
        kind: p.reach === "place" && p.lat !== null ? "place" : p.reach === "country" && p.lat !== null ? "country" : "everywhere",
      })),
    [problems],
  );
  const everywhere = useMemo(() => markers.filter((m) => m.kind === "everywhere"), [markers]);
  const located = useMemo(() => markers.filter((m) => m.kind !== "everywhere"), [markers]);
  /** Countries with at least one located Problem, and how many. */
  const countryLoad = useMemo(() => {
    const load = new Map<string, number>();
    for (const m of located) if (m.countryNum) load.set(m.countryNum, (load.get(m.countryNum) ?? 0) + 1);
    return load;
  }, [located]);
  /** Pairs of located Problems that share a tag; each pair once. */
  const arcs = useMemo(() => {
    const out: [Marker, Marker][] = [];
    const seen = new Set<string>();
    for (let i = 0; i < located.length; i++)
      for (let j = i + 1; j < located.length; j++) {
        const a = located[i];
        const b = located[j];
        if (a.lat === b.lat && a.lng === b.lng) continue;
        if (!a.tags.some((t) => b.tags.includes(t))) continue;
        const key = `${a.id}|${b.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          out.push([a, b]);
        }
      }
    return out;
  }, [located]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const { w, h, dpr } = sizeRef.current;
    if (!w || !h) return;
    const rotate = rotateRef.current;
    const radius = Math.min(w, h) * 0.36 * zoomRef.current;
    const cx = w / 2;
    const cy = h / 2;
    const projection = geoOrthographic().scale(radius).translate([cx, cy]).rotate(rotate).clipAngle(90);
    const path = geoPath(projection, ctx);
    const focus = selectedRef.current ?? hoverRef.current;
    const time = performance.now() / 1000;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    for (const [nx, ny, nr, rgb] of NEBULA) {
      const r = Math.max(w, h) * nr;
      const g = ctx.createRadialGradient(w * nx, h * ny, 0, w * nx, h * ny, r);
      g.addColorStop(0, `rgba(${rgb}, 0.26)`);
      g.addColorStop(0.45, `rgba(${rgb}, 0.09)`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    // Atmosphere, then the ocean.
    const atmo = ctx.createRadialGradient(cx, cy, radius * 0.92, cx, cy, radius * 1.25);
    atmo.addColorStop(0, "rgba(90, 190, 255, 0.45)");
    atmo.addColorStop(1, "rgba(90, 190, 255, 0)");
    ctx.fillStyle = atmo;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.25, 0, Math.PI * 2);
    ctx.fill();
    const ocean = ctx.createRadialGradient(cx - radius * 0.35, cy - radius * 0.35, radius * 0.1, cx, cy, radius);
    ocean.addColorStop(0, "#0c2544");
    ocean.addColorStop(1, "#030915");
    ctx.fillStyle = ocean;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    path(geoGraticule10());
    ctx.strokeStyle = "rgba(110, 215, 255, 0.07)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Countries: lit by how many Problems they hold; the focused Problem's country glows orange.
    const focusEverywhere = focus?.kind === "everywhere";
    if (countries) {
      for (const c of countries) {
        const load = countryLoad.get(c.id) ?? 0;
        const isFocus = !!focus && focus.countryNum === c.id;
        ctx.beginPath();
        path(c.geometry);
        ctx.fillStyle = isFocus
          ? "rgba(255, 122, 69, 0.55)"
          : focusEverywhere
            ? "rgba(110, 231, 183, 0.32)"
            : load
              ? `rgba(45, 212, 191, ${Math.min(0.55, 0.18 + load * 0.04)})`
              : "rgba(30, 64, 90, 0.75)";
        ctx.fill();
        ctx.strokeStyle = isFocus ? "rgba(255, 180, 140, 0.9)" : "rgba(140, 220, 255, 0.35)";
        ctx.lineWidth = isFocus ? 1.6 : 0.8;
        ctx.stroke();
      }
    }

    // Arcs between Problems that share a tag.
    ctx.globalCompositeOperation = "lighter";
    for (const [a, b] of arcs) {
      const lit = !!focus && (focus.id === a.id || focus.id === b.id);
      if (focus && !lit) continue;
      ctx.beginPath();
      path({ type: "LineString", coordinates: [[a.lng!, a.lat!], [b.lng!, b.lat!]] });
      ctx.strokeStyle = lit ? "rgba(255, 170, 120, 0.85)" : `rgba(${COLORS.arc}, 0.32)`;
      ctx.lineWidth = lit ? 2.6 : 1.6;
      ctx.stroke();
    }

    const screen: { m: Marker; x: number; y: number; r: number }[] = [];

    // Everywhere Problems orbit the globe; the focused one reaches every country.
    const n = everywhere.length;
    everywhere.forEach((m, i) => {
      const angle = (i / Math.max(1, n)) * Math.PI * 2 + time * 0.05 - (rotate[0] * Math.PI) / 180;
      const x = cx + Math.cos(angle) * radius * ORBIT;
      const y = cy + Math.sin(angle) * radius * ORBIT * 0.55;
      const r = 5 + Math.sqrt(m.facingCount) * 1.2;
      const isFocus = focus?.id === m.id;
      if (isFocus && countries) {
        ctx.strokeStyle = `rgba(${COLORS.everywhere}, 0.35)`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (const c of countries) {
          const [lng, lat] = c.centroid;
          if (!visible(lng, lat, rotate)) continue;
          const p = projection([lng, lat]);
          if (!p) continue;
          ctx.moveTo(x, y);
          ctx.lineTo(p[0], p[1]);
        }
        ctx.stroke();
      } else if (!focus) {
        // A faint tether to the globe's edge so each satellite reads as part of the Earth.
        const ex = cx + Math.cos(angle) * radius;
        const ey = cy + Math.sin(angle) * radius * 0.55;
        ctx.strokeStyle = `rgba(${COLORS.everywhere}, 0.25)`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
      glow(ctx, x, y, r, COLORS.everywhere, focus && !isFocus ? 0.25 : 1);
      screen.push({ m, x, y, r });
    });

    // Located Problems. Normal blending: many pins in one country must not add up to a white blob.
    ctx.globalCompositeOperation = "source-over";
    for (const m of located) {
      if (!visible(m.lng!, m.lat!, rotate)) continue;
      const p = projection([m.lng!, m.lat!]);
      if (!p) continue;
      const r = (m.kind === "place" ? 3.5 : 5) + Math.sqrt(m.facingCount) * 1.1;
      const dim = !!focus && focus.id !== m.id && !arcs.some(([a, b]) => (a.id === focus.id && b.id === m.id) || (b.id === focus.id && a.id === m.id));
      glow(ctx, p[0], p[1], r, m.kind === "place" ? COLORS.place : COLORS.country, dim ? 0.25 : 1);
      if (m.kind === "country") {
        ctx.strokeStyle = `rgba(${COLORS.country}, ${dim ? 0.2 : 0.8})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p[0], p[1], r + 4 + Math.sin(time * 2) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      screen.push({ m, x: p[0], y: p[1], r });
    }
    ctx.globalCompositeOperation = "source-over";
    screenRef.current = screen;

    // Labels: the focused Problem, else the city names of the busiest pins.
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    const label = (text: string, x: number, y: number, px: number, color: string) => {
      ctx.font = `600 ${px}px ui-sans-serif, system-ui, sans-serif`;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "rgba(0, 0, 0, 0.85)";
      ctx.strokeText(text, x, y);
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    };
    const placed: [number, number, number, number][] = [];
    const overlaps = (box: [number, number, number, number]) => placed.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]);

    // The focused Problem first: its title, and where it happens on the line below.
    if (focus) {
      const s = screen.find((e) => e.m.id === focus.id);
      if (s) {
        const x = s.x + s.r + 8;
        const title = truncate(focus.title, 48);
        ctx.font = "600 15px ui-sans-serif, system-ui, sans-serif";
        const width = Math.max(ctx.measureText(title).width, 120);
        label(title, x, s.y - 8, 15, "#ffffff");
        // Light tint, not the pin colour: the focused country is lit orange underneath.
        label(focus.where, x, s.y + 11, 13, focus.kind === "place" ? "#ffd9c7" : focus.kind === "country" ? "#e4dcff" : "#c9f7e4");
        placed.push([x - 4, s.y - 19, x + width + 4, s.y + 21]);
      }
    }

    // City and country names stay visible while hovering; ones linked to the focus are brighter.
    const linked = (m: Marker) => !!focus && arcs.some(([a, b]) => (a.id === focus.id && b.id === m.id) || (b.id === focus.id && a.id === m.id));
    const named = [...screen]
      .filter((e) => e.m.kind !== "everywhere" && e.m.id !== focus?.id)
      .sort((a, b) => Number(linked(b.m)) - Number(linked(a.m)) || b.m.facingCount - a.m.facingCount);
    const seen = new Set<string>(); // one label per city, however many Problems it has
    for (const e of named.slice(0, 60)) {
      const text = e.m.where.split(",")[0];
      if (seen.has(text)) continue;
      ctx.font = "600 13px ui-sans-serif, system-ui, sans-serif";
      const box: [number, number, number, number] = [e.x + e.r + 6, e.y - 9, e.x + e.r + 10 + ctx.measureText(text).width, e.y + 9];
      if (overlaps(box)) continue;
      placed.push(box);
      seen.add(text);
      label(text, box[0], e.y, 13, !focus || linked(e.m) ? "#e6f6ff" : "rgba(230, 246, 255, 0.55)");
    }
  }, [arcs, countries, countryLoad, everywhere, located]);

  // Animation: slow spin when idle (not for reduced motion), satellites drift.
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      if (!reduce && !draggingRef.current && !selectedRef.current && now - idleSinceRef.current > 2500) {
        rotateRef.current = [rotateRef.current[0] + dt * 0.006, rotateRef.current[1], 0];
      }
      draw();
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameRef.current);
  }, [draw]);

  // Canvas size follows its box.
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const { width, height } = wrap.getBoundingClientRect();
      sizeRef.current = { w: width, h: height, dpr };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  const hit = (clientX: number, clientY: number) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let best: Marker | null = null;
    let bestD = Infinity;
    for (const e of screenRef.current) {
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < e.r + 8 && d < bestD) {
        best = e.m;
        bestD = d;
      }
    }
    return best;
  };

  const zoom = (factor: number) => {
    zoomRef.current = Math.min(4, Math.max(0.6, zoomRef.current * factor));
    idleSinceRef.current = performance.now();
  };

  // Wheel zoom without scrolling the page.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1);
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, []);

  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, moved: false };
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (d) {
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
      const speed = 0.3 / zoomRef.current;
      const [l, p] = rotateRef.current;
      rotateRef.current = [l + dx * speed, Math.max(-70, Math.min(70, p - dy * speed)), 0];
      d.x = e.clientX;
      d.y = e.clientY;
      idleSinceRef.current = performance.now();
      return;
    }
    const m = hit(e.clientX, e.clientY);
    hoverRef.current = m;
    e.currentTarget.style.cursor = m ? "pointer" : "grab";
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    draggingRef.current = false;
    idleSinceRef.current = performance.now();
    if (d && !d.moved) setSelected(hit(e.clientX, e.clientY));
  };

  const counts = {
    place: markers.filter((m) => m.kind === "place").length,
    country: markers.filter((m) => m.kind === "country").length,
    everywhere: everywhere.length,
  };
  const panel = "border border-white/10 bg-black/55 shadow-sm backdrop-blur-md";

  return (
    <div ref={wrapRef} className={cn("relative overflow-hidden bg-black text-white", className)}>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 size-full cursor-grab touch-none"
        role="img"
        aria-label={`Globe of ${markers.length} problems: ${counts.place} in a city, ${counts.country} across a country, ${counts.everywhere} everywhere.`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => (hoverRef.current = null)}
      />

      {/* The same Problems as a list, for screen readers and keyboard users. */}
      <ul className="sr-only">
        {markers.map((m) => (
          <li key={m.id}>
            <Link href={m.href}>
              {m.title} ({m.where})
            </Link>
          </li>
        ))}
      </ul>

      <div className={cn("absolute bottom-4 left-1/2 flex -translate-x-1/2 flex-wrap items-center justify-center gap-3 rounded-full px-4 py-2 text-[13px]", panel)}>
        <Legend color={COLORS.place} label={`In a city · ${counts.place}`} />
        <Legend color={COLORS.country} label={`Across a country · ${counts.country}`} />
        <Legend color={COLORS.everywhere} label={`Everywhere · ${counts.everywhere}`} />
      </div>

      <div className={cn("absolute right-4 bottom-4 flex flex-col overflow-hidden rounded-lg sm:right-5 sm:bottom-5", panel)}>
        <button type="button" aria-label="Zoom in" onClick={() => zoom(1.25)} className="grid size-9 place-items-center hover:bg-white/10">
          <PlusIcon className="size-4" />
        </button>
        <button type="button" aria-label="Zoom out" onClick={() => zoom(1 / 1.25)} className="grid size-9 place-items-center hover:bg-white/10">
          <MinusIcon className="size-4" />
        </button>
      </div>

      {selected && (
        <div className={cn("absolute top-20 right-4 w-[min(22rem,calc(100%-2rem))] rounded-2xl p-4 sm:right-5", panel)}>
          <div className="flex items-start justify-between gap-3">
            <p className="flex items-center gap-2 text-[11px] font-semibold tracking-wider uppercase" style={{ color: `rgb(${COLORS[selected.kind]})` }}>
              <span className="size-1.5 rounded-full" style={{ background: `rgb(${COLORS[selected.kind]})` }} />
              {selected.where}
            </p>
            <button type="button" aria-label="Close" onClick={() => setSelected(null)} className="-m-1 rounded p-1 hover:bg-white/10">
              <XIcon className="size-4" />
            </button>
          </div>
          <p className="mt-2 font-display text-lg leading-snug font-bold">{selected.title}</p>
          <p className="mt-1 text-sm text-white/65">
            {selected.facingCount} {selected.facingCount === 1 ? "person faces" : "people face"} this
            {selected.tags.length > 0 && <> · {selected.tags.map((t) => `#${t}`).join(" ")}</>}
          </p>
          <Link href={selected.href} className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-md bg-white px-3 text-[13px] font-semibold text-black hover:bg-white/85">
            Open problem <ArrowUpRightIcon className="size-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-white/85">
      <span className="size-2.5 rounded-full" style={{ background: `rgb(${color})`, boxShadow: `0 0 10px rgb(${color})` }} />
      {label}
    </span>
  );
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
  g.addColorStop(0, `rgba(${rgb}, ${0.55 * alpha})`);
  g.addColorStop(0.45, `rgba(${rgb}, ${0.18 * alpha})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
  ctx.fill();
  // A solid coloured dot with a white centre: readable even where pins crowd.
  ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255, 255, 255, ${0.9 * alpha})`;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
