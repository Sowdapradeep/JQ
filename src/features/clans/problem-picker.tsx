"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2Icon, PlusIcon, SearchIcon, XIcon } from "lucide-react";
import {
  addProblemToClanAction,
  searchProblemsForClanAction,
  type ClanProblemOption,
} from "@/app/(shell)/(contained)/clans/rooms-actions";
import { IMPACT_LABELS } from "@/features/problems/labels";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";
import { fieldControl } from "@/ui/input";

/**
 * Searchable problem selector used both during Clan creation (/clans/new) and when
 * adding a problem statement from an existing Clan page (/clans/[slug]).
 */
export function ProblemPicker({
  name,
  initialProblems = [],
  excludeIds = [],
  selected,
  onSelect,
  inputId = "problem-search",
}: {
  name?: string;
  initialProblems?: ClanProblemOption[];
  excludeIds?: string[];
  selected?: ClanProblemOption | null;
  onSelect?: (problem: ClanProblemOption | null) => void;
  inputId?: string;
}) {
  const [internalSelected, setInternalSelected] = useState<ClanProblemOption | null>(null);
  const current = selected !== undefined ? selected : internalSelected;
  const setSelection = (next: ClanProblemOption | null) => {
    if (selected === undefined) setInternalSelected(next);
    onSelect?.(next);
  };

  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<ClanProblemOption[]>(initialProblems);
  const [searching, setSearching] = useState(false);
  const excludeKey = excludeIds.join(",");
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleSearch = (next: string) => {
    setQuery(next);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    const trimmed = next.trim();
    if (!trimmed && initialProblems.length > 0) {
      setOptions(initialProblems);
      setSearching(false);
      return;
    }
    setSearching(true);
    timerRef.current = window.setTimeout(async () => {
      try {
        const res = await searchProblemsForClanAction(trimmed);
        setOptions(res);
      } finally {
        setSearching(false);
      }
    }, 200);
  };

  const excluded = new Set(excludeKey ? excludeKey.split(",") : []);
  const visible = options.filter((o) => !excluded.has(o.id));

  return (
    <div className="grid gap-3">
      {name && <input type="hidden" name={name} value={current?.id ?? ""} />}

      {current ? (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-brand/40 bg-brand/10 p-3.5">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-brand">
              <CheckCircle2Icon className="size-3.5 shrink-0" aria-hidden="true" />
              Selected problem
            </p>
            <p className="mt-1 truncate text-sm font-semibold">{current.title}</p>
            <p className="truncate text-xs text-muted-foreground">Who experiences it: {current.whoExperiences}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Clear selected problem"
            onClick={() => setSelection(null)}
          >
            <XIcon className="size-4" />
          </Button>
        </div>
      ) : (
        <>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              id={inputId}
              type="search"
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search existing problems by title or topic…"
              aria-label="Search existing problems"
              className={cn(fieldControl, "min-h-11 pr-3.5 pl-10")}
            />
          </div>

          <div className="max-h-56 overflow-y-auto rounded-2xl border border-foreground/10 bg-muted/20 p-1.5">
            {searching ? (
              <p className="px-3 py-4 text-center text-xs text-muted-foreground">Searching problems…</p>
            ) : visible.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                {query.trim() ? "No matching problems found." : "No problems available to link yet."}
              </p>
            ) : (
              <ul className="grid gap-1" role="listbox" aria-label="Matching problems">
                {visible.map((p) => {
                  const impactLabel = IMPACT_LABELS[p.impact as keyof typeof IMPACT_LABELS]?.toLowerCase() ?? p.impact;
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => setSelection(p)}
                        className="flex w-full items-start justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-card"
                      >
                        <div className="min-w-0">
                          <span className="block truncate text-sm font-semibold">{p.title}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {p.whoExperiences} · {impactLabel} impact
                          </span>
                        </div>
                        <span className="mt-0.5 shrink-0 rounded-full border border-foreground/15 px-2.5 py-0.5 text-[11px] font-semibold">
                          Choose
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Shown on an existing Clan page (/clans/[slug]) for the Clan Owner so they can search & add
 * an existing Problem statement or post a brand-new Problem directly into this Clan.
 */
export function AddProblemToClan({
  clanId,
  clanSlug,
  existingProblemIds,
  initialProblems,
}: {
  clanId: string;
  clanSlug: string;
  existingProblemIds: string[];
  initialProblems: ClanProblemOption[];
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<ClanProblemOption | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const onConfirm = () => {
    if (!selected) return;
    setError(null);
    startTransition(async () => {
      const res = await addProblemToClanAction(clanId, clanSlug, selected.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSelected(null);
      setOpen(false);
    });
  };

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="brand" size="sm" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          <PlusIcon className="size-4" />
          {open ? "Close picker" : "Add problem statement"}
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href={`/problems/new?clan=${encodeURIComponent(clanId)}`}>
            <PlusIcon className="size-4" />
            Post new problem
          </Link>
        </Button>
      </div>

      {open && (
        <div className="grid gap-3 rounded-2xl border border-foreground/10 bg-card p-4 shadow-xs">
          <ProblemPicker
            initialProblems={initialProblems}
            excludeIds={existingProblemIds}
            selected={selected}
            onSelect={setSelected}
            inputId="clan-add-problem-search"
          />
          {error && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" variant="brand" size="sm" disabled={!selected || pending} onClick={onConfirm}>
              {pending ? "Adding…" : "Add to Clan"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
