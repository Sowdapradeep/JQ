import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeftIcon } from "lucide-react";
import { getEarthProblems, getUniverseGraph } from "@/core/universe";
import { EarthView } from "@/features/universe/earth-view";
import { UniverseGraphView } from "@/features/universe/universe-graph";
import { cn } from "@/ui/cn";
import { getDb } from "@/server/db";

export const metadata: Metadata = { title: "Problem Universe" };

type View = "network" | "earth";

async function Universe({ searchParams }: { searchParams: PageProps<"/universe">["searchParams"] }) {
  await connection();
  const { view: raw } = await searchParams;
  const view: View = raw === "earth" ? "earth" : "network";
  const db = await getDb();
  return (
    <>
      {view === "earth" ? (
        <EarthView problems={await getEarthProblems(db)} className="h-dvh w-full" />
      ) : (
        <UniverseGraphView graph={await getUniverseGraph(db)} alwaysDark className="h-dvh w-full" />
      )}
      <ViewSwitch view={view} />
    </>
  );
}

/** Network | Earth. Links, so each view has its own address and works without JavaScript. */
function ViewSwitch({ view }: { view: View }) {
  const item = (v: View, label: string, href: string) => (
    <Link
      href={href}
      aria-current={view === v ? "page" : undefined}
      className={cn(
        "rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
        view === v ? "bg-white text-black" : "text-white/75 hover:bg-white/10 hover:text-white",
      )}
    >
      {label}
    </Link>
  );
  return (
    <nav
      aria-label="Universe view"
      className="absolute top-4 left-1/2 flex -translate-x-1/2 gap-1 rounded-full border border-white/10 bg-black/55 p-1 backdrop-blur-md sm:top-5"
    >
      {item("network", "Network", "/universe")}
      {item("earth", "Earth", "/universe?view=earth")}
    </nav>
  );
}

export default function UniversePage({ searchParams }: PageProps<"/universe">) {
  return (
    <div className="dark relative h-dvh w-full bg-black text-foreground">
      <Suspense fallback={<div className="grid h-dvh place-items-center text-sm text-muted-foreground">Mapping the universe…</div>}>
        <Universe searchParams={searchParams} />
      </Suspense>
      <Link
        href="/"
        className="absolute bottom-14 left-4 inline-flex h-8 items-center gap-1.5 rounded-md border border-border/70 bg-card/80 px-3 text-[13px] shadow-sm backdrop-blur-md hover:bg-muted dark:border-white/10 dark:bg-black/55 dark:hover:bg-white/10 sm:bottom-16 sm:left-5"
      >
        <ArrowLeftIcon className="size-3.5" /> Back to Connectify
      </Link>
    </div>
  );
}
