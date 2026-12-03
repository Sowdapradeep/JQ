"use client";

import dynamic from "next/dynamic";
import type { EarthProblem, UniverseGraph } from "@/core/universe";
import type { UniverseLook } from "./graph-looks";

const DynamicUniverseGraph = dynamic(
  () => import("./universe-graph").then((m) => m.UniverseGraphView),
  { ssr: false },
);

const DynamicEarthView = dynamic(
  () => import("./earth-view").then((m) => m.EarthView),
  { ssr: false },
);

export function LazyUniverseGraphView(props: {
  graph: UniverseGraph;
  alwaysDark?: boolean;
  look?: UniverseLook;
  className?: string;
}) {
  return <DynamicUniverseGraph {...props} />;
}

export function LazyEarthView(props: { problems: EarthProblem[]; className?: string }) {
  return <DynamicEarthView {...props} />;
}
