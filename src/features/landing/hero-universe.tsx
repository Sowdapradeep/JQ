"use client";

import dynamic from "next/dynamic";
import type { UniverseGraph } from "@/core/universe";

const UniverseGraphView = dynamic(
  () => import("@/features/universe/universe-graph").then((m) => m.UniverseGraphView),
  { ssr: false },
);

/** Defers d3-force and canvas rendering until after the hero headline paints. */
export function HeroUniverse({ graph, className }: { graph: UniverseGraph; className?: string }) {
  return <UniverseGraphView graph={graph} variant="backdrop" className={className} />;
}
