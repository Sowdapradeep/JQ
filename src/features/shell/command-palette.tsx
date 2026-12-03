"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import { CornerDownLeftIcon, PlusIcon, SearchIcon, UserIcon, UsersIcon, type LucideIcon } from "lucide-react";
import { cn } from "@/ui/cn";
import { PRIMARY_NAV, SECONDARY_NAV } from "./site";

type Command = { id: string; label: string; group: string; href: string; icon: LucideIcon; keywords?: string };

const COMMANDS: Command[] = [
  { id: "post", label: "Post a problem", group: "Actions", href: "/problems/new", icon: PlusIcon, keywords: "new create" },
  { id: "new-clan", label: "Create a Clan", group: "Actions", href: "/clans/new", icon: UsersIcon, keywords: "new team" },
  ...[...PRIMARY_NAV, ...SECONDARY_NAV].map((n) => ({ id: n.href, label: n.label, group: "Go to", href: n.href, icon: n.icon })),
  { id: "profile", label: "My profile", group: "Go to", href: "/profile", icon: UserIcon, keywords: "account me" },
];

/** ⌘K / Ctrl+K quick navigation; typing anything also offers a full search of Problems, Clans and people. */
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const router = useRouter();

  const results = useMemo(() => {
    const q = query.trim();
    if (!q) return COMMANDS;
    const matches = COMMANDS.filter((c) => `${c.label} ${c.keywords ?? ""}`.toLowerCase().includes(q.toLowerCase()));
    const searchAll: Command = { id: "search", label: `Search for “${q}”`, group: "Search", href: `/search?q=${encodeURIComponent(q)}`, icon: SearchIcon };
    return q.length >= 2 ? [searchAll, ...matches] : matches;
  }, [query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setQuery("");
      setActive(0);
    }
  };

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Trigger
        aria-label="Jump to… (Ctrl K)"
        className="flex size-[clamp(1.625rem,7.2vw,2rem)] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:size-10 xl:w-auto xl:border xl:border-foreground/10 xl:px-3.5 xl:text-[13px]"
      >
        <SearchIcon className="size-[clamp(0.875rem,3.8vw,1.05rem)] shrink-0 sm:size-4" />
        <kbd className="hidden rounded-md border bg-card px-1.5 font-sans text-[11px] font-medium xl:inline-block">Ctrl K</kbd>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] data-[state=open]:animate-fade-in" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed top-[15vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 overflow-hidden rounded-xl border bg-popover shadow-2xl data-[state=open]:animate-fade-in"
        >
          <DialogPrimitive.Title className="sr-only">Quick navigation</DialogPrimitive.Title>
          <div className="flex items-center gap-2 border-b px-3">
            <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
            <input
              autoFocus
              value={query}
              role="combobox"
              aria-expanded="true"
              aria-controls="command-results"
              aria-activedescendant={results[active] ? `cmd-${results[active].id}` : undefined}
              aria-label="Search or jump to…"
              placeholder="Search problems, Clans, people, or jump to…"
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActive((i) => (results.length ? (i + 1) % results.length : 0));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
                } else if (e.key === "Enter" && results[active]) {
                  e.preventDefault();
                  go(results[active].href);
                }
              }}
              className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          <ul id="command-results" role="listbox" className="max-h-80 overflow-y-auto p-1.5">
            {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted-foreground">No results.</li>}
            {results.map((c, i) => {
              const header = i === 0 || results[i - 1].group !== c.group ? c.group : null;
              const Icon = c.icon;
              return (
                <li key={c.id} role="presentation">
                  {header && <p className="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground">{header}</p>}
                  <div
                    id={`cmd-${c.id}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseMove={() => setActive(i)}
                    onClick={() => go(c.href)}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-2 text-sm",
                      i === active && "bg-muted",
                    )}
                  >
                    <Icon className="size-4 text-muted-foreground" />
                    <span className="flex-1">{c.label}</span>
                    {i === active && <CornerDownLeftIcon className="size-3.5 text-muted-foreground" />}
                  </div>
                </li>
              );
            })}
          </ul>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
