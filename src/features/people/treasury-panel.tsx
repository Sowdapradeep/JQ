import Link from "next/link";
import { StarIcon } from "lucide-react";
import type { Treasury } from "@/core/treasury";
import { formatReward } from "@/app/(shell)/(contained)/treasure-hunt/reward";
import { Panel } from "@/features/page/page-body";

/** Treasury: the main badge (Starred Survivor wins), then solutions proposed and completed paid work. */
export function TreasuryPanel({ treasury }: { treasury: Treasury }) {
  const wins = treasury.starredWins.length;
  return (
    <Panel as="section" tone="night" aria-labelledby="treasury-heading" className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_100%_0%,rgba(255,214,10,0.25),transparent_70%)]" />
      <div className="relative">
        <h2 id="treasury-heading" className="font-mono text-[11px] tracking-[0.14em] text-[#f4efe9]/60 uppercase">
          Treasury
        </h2>
        <div className="mt-4 flex items-center gap-4">
          <span className="flex size-16 shrink-0 -rotate-6 items-center justify-center rounded-full bg-signal text-signal-foreground shadow-[0_10px_30px_-10px_rgba(255,214,10,0.9)]">
            <StarIcon className="size-7 fill-current" aria-hidden="true" />
          </span>
          <p>
            <span className="block font-display text-4xl leading-none font-black">{wins}</span>
            <span className="text-sm text-[#f4efe9]/75">{wins === 1 ? "Starred Survivor win" : "Starred Survivor wins"}</span>
          </p>
        </div>
        {wins > 0 && (
          <ul aria-label="Problems solved" className="mt-4 grid gap-1.5">
            {treasury.starredWins.map((p) => (
              <li key={p.id}>
                <Link href={`/problems/${p.id}`} className="text-[15px] underline-offset-4 hover:text-[#ffd60a] hover:underline">
                  ★ {p.title}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-white/10 pt-5">
          <div>
            <dt className="text-sm text-[#f4efe9]/60">Solutions proposed</dt>
            <dd className="font-display text-2xl font-black">{treasury.solutionsProposed.length}</dd>
          </div>
          <div>
            <dt className="text-sm text-[#f4efe9]/60">Paid jobs done</dt>
            <dd className="font-display text-2xl font-black">{treasury.huntsCompleted.length}</dd>
          </div>
        </dl>
        {treasury.huntsCompleted.length > 0 && (
          <ul aria-label="Completed Treasure Hunt jobs" className="mt-4 grid gap-1.5">
            {treasury.huntsCompleted.map((h) => (
              <li key={h.id} className="flex justify-between gap-3 text-sm">
                <Link href={`/treasure-hunt/${h.id}`} className="truncate hover:text-[#ffd60a]">
                  {h.title}
                </Link>
                <span className="shrink-0 font-mono text-[#ffd60a]">{formatReward(h.reward)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
