"use client";

import Link from "next/link";
import { FlameIcon, SearchIcon, TagIcon, TrophyIcon, UsersRoundIcon } from "lucide-react";
import { pages } from "@/config/pages";
import type { ClanSort } from "@/core/clans";
import { T, useT } from "@/i18n/t";
import { cn } from "@/ui/cn";

const CLAN_TABS: { id: ClanSort; label: string; icon: typeof UsersRoundIcon }[] = [
  { id: "all", label: "All Clans", icon: UsersRoundIcon },
  { id: "top", label: "Top Clans", icon: TrophyIcon },
  { id: "trending", label: "Trending Clans", icon: FlameIcon },
];

export function clanHref({ query = "", domain = "", sort = "all" }: { query?: string; domain?: string; sort?: ClanSort }) {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  if (domain.trim()) params.set("domain", domain.trim());
  if (sort !== "all") params.set("sort", sort);
  const qs = params.toString();
  return qs ? `/clans?${qs}` : "/clans";
}

/** Search Clans by name/description AND filter by problem domain, plus All / Top / Trending tabs. */
export function ClanSearchForm({
  query = "",
  domain = "",
  sort = "all",
  domains = [],
}: {
  query?: string;
  domain?: string;
  sort?: ClanSort;
  domains?: string[];
}) {
  const copy = pages.clans;
  const t = useT();

  return (
    <div className="grid gap-4">
      <form
        action="/clans"
        role="search"
        className="flex w-full max-w-3xl flex-col gap-2 rounded-3xl bg-[#fff8f2] p-2 shadow-[0_10px_30px_-12px_rgba(18,17,16,0.45)] sm:flex-row sm:items-center sm:rounded-full sm:p-1.5"
      >
        {sort !== "all" && <input type="hidden" name="sort" value={sort} />}
        <div className="flex min-w-0 flex-1 items-center gap-2 px-2 sm:px-0">
          <SearchIcon className="ml-2 size-5 shrink-0 text-[#121110]/50" aria-hidden="true" />
          <label htmlFor="clan-q" className="sr-only">
            <T>{copy.searchLabel}</T>
          </label>
          <input
            id="clan-q"
            name="q"
            type="search"
            defaultValue={query}
            placeholder={t(copy.searchPlaceholder)}
            maxLength={100}
            className="h-11 min-w-0 flex-1 bg-transparent text-base text-[#121110] placeholder:text-[#121110]/45 focus:outline-none"
          />
        </div>

        <div className="flex min-w-0 items-center gap-2 border-t border-[#121110]/10 pt-2 sm:w-56 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-3">
          <TagIcon className="size-4 shrink-0 text-[#121110]/50" aria-hidden="true" />
          <label htmlFor="clan-domain" className="sr-only">
            <T>Filter by domain</T>
          </label>
          <input
            id="clan-domain"
            name="domain"
            type="search"
            list="clan-domain-options"
            defaultValue={domain}
            placeholder={t("Domain (e.g. Water)")}
            maxLength={60}
            className="h-10 min-w-0 flex-1 bg-transparent text-sm text-[#121110] placeholder:text-[#121110]/45 focus:outline-none"
          />
          <datalist id="clan-domain-options">
            {domains.map((d) => (
              <option key={d} value={d} />
            ))}
          </datalist>
        </div>

        <button type="submit" className="h-10 shrink-0 rounded-full bg-[#121110] px-5 text-sm font-semibold text-[#f4efe9] hover:bg-[#121110]/85 sm:h-11">
          <T>{copy.searchButton}</T>
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
        <nav
          aria-label="Clan views"
          className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/15 bg-white/10 p-1 backdrop-blur"
        >
          {CLAN_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.id === sort;
            return (
              <Link
                key={tab.id}
                href={clanHref({ query, domain, sort: tab.id })}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap transition-colors sm:h-9 sm:gap-1.5 sm:px-3.5 sm:text-sm",
                  active ? "bg-[#f4efe9] text-[#121110]" : "text-[#f4efe9]/80 hover:text-white",
                )}
              >
                <Icon className={cn("size-3.5 sm:size-4", active && "text-brand")} aria-hidden="true" />
                <T>{tab.label}</T>
              </Link>
            );
          })}
        </nav>

        {domains.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Quick domain filters">
            {domains.slice(0, 5).map((d) => {
              const active = domain.toLowerCase() === d.toLowerCase();
              return (
                <Link
                  key={d}
                  href={clanHref({ query, domain: active ? "" : d, sort })}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-[#ffd60a] bg-[#ffd60a] text-[#121110]"
                      : "border-white/15 bg-white/5 text-[#f4efe9]/80 hover:bg-white/15 hover:text-white",
                  )}
                >
                  {d}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
