import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeftIcon } from "lucide-react";
import { EarthView } from "@/features/universe/earth-view";
import { isLook, LOOK_NAMES, LOOKS, type UniverseLook } from "@/features/universe/graph-looks";
import { UniverseGraphView } from "@/features/universe/universe-graph";
import { OnboardingGate } from "@/features/onboarding/onboarding-gate";
import { cn } from "@/ui/cn";
import { cachedEarthProblems, cachedUniverseGraph } from "@/server/cached";

export const metadata: Metadata = { title: "Problem Universe" };

type View = "network" | "earth";

async function Universe({ searchParams }: { searchParams: PageProps<"/universe">["searchParams"] }) {
  await connection();
  const { view: raw, look: rawLook } = await searchParams;
  const view: View = raw === "earth" ? "earth" : "network";
  const look: UniverseLook = isLook(rawLook) ? rawLook : "e-universe";
  return (
    <>
      {view === "earth" ? (
        <EarthView problems={await cachedEarthProblems()} className="h-dvh w-full" />
      ) : (
        <UniverseGraphView graph={await cachedUniverseGraph()} alwaysDark look={look} className="h-dvh w-full" />
      )}
      <ViewSwitch view={view} look={look} />
      {view === "network" && <LookPicker look={look} />}
    </>
  );
}

/** Network | Earth. Links, so each view has its own address and works without JavaScript. */
function ViewSwitch({ view, look }: { view: View; look: UniverseLook }) {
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
      {item("network", "Network", look === "e-universe" ? "/universe" : `/universe?look=${look}`)}
      {item("earth", "Earth", "/universe?view=earth")}
    </nav>
  );
}

/** How the network is drawn. E-universe is the original; the others are alternatives to compare. */
function LookPicker({ look }: { look: UniverseLook }) {
  return (
    <nav
      aria-label="Network look"
      className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/10 bg-black/55 p-1 text-xs whitespace-nowrap backdrop-blur-md sm:bottom-5"
    >
      <span className="px-2 text-white/55">Look</span>
      {LOOKS.map((l) => (
        <Link
          key={l}
          href={l === "e-universe" ? "/universe" : `/universe?look=${l}`}
          aria-current={look === l ? "true" : undefined}
          className={cn(
            "rounded-full px-3 py-1 font-semibold transition-colors",
            look === l ? "bg-white text-black" : "text-white/70 hover:bg-white/10 hover:text-white",
          )}
        >
          {LOOK_NAMES[l]}
        </Link>
      ))}
    </nav>
  );
}

export default function UniversePage({ searchParams }: PageProps<"/universe">) {
  return (
    <div className="dark relative h-dvh w-full bg-black text-foreground">
      <Suspense fallback={null}>
        <OnboardingGate />
      </Suspense>
      <h1 className="sr-only">Problem Universe: how problems, tags, people and Clans connect</h1>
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
