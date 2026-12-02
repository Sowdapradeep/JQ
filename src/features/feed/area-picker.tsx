"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircleIcon, MapPinIcon } from "lucide-react";
import type { AreaOption } from "@/core/places";
import { cn } from "@/ui/cn";
import { useT } from "@/i18n/t";

const COOKIE = "cx-area"; // same name as AREA_COOKIE in src/server/area.ts (server-only module)

/**
 * "Problems in: …" above a feed. Choosing a place shows the problems that affect people there and
 * remembers it for the other feeds (cookie, one year). The address also gets `?in=`, so a copied
 * link shows exactly the same list. While the new list loads, the picker says so.
 */
export function AreaPicker({
  value,
  basePath,
  options,
}: {
  value: string;
  basePath: string;
  options: { countries: AreaOption[]; places: AreaOption[] };
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const t = useT();
  const choose = (next: string) => {
    document.cookie = next ? `${COOKIE}=${encodeURIComponent(next)}; path=/; max-age=31536000; samesite=lax` : `${COOKIE}=; path=/; max-age=0`;
    startTransition(() => router.push(`${basePath}${basePath.includes("?") ? "&" : "?"}in=${encodeURIComponent(next)}`, { scroll: false }));
  };
  return (
    <label
      aria-busy={pending}
      className="inline-flex max-w-full items-center gap-2 rounded-full border border-foreground/15 bg-card py-1.5 pr-2 pl-4 text-sm font-medium"
    >
      {pending ? (
        <LoaderCircleIcon className="size-4 shrink-0 animate-spin text-brand" aria-hidden="true" />
      ) : (
        <MapPinIcon className="size-4 shrink-0 text-brand" aria-hidden="true" />
      )}
      <span className="shrink-0">{t(pending ? "Loading…" : "Problems in")}</span>
      <select
        aria-label="Problems in"
        value={value}
        onChange={(e) => choose(e.target.value)}
        className={cn(
          "min-h-9 min-w-0 max-w-[16rem] cursor-pointer truncate rounded-full bg-muted px-3 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring",
          pending && "opacity-60",
        )}
      >
        <option value="">{t("Anywhere")}</option>
        {options.places.length > 0 && (
          <optgroup label={t("Cities")}>
            {options.places.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label} ({o.count})
              </option>
            ))}
          </optgroup>
        )}
        {options.countries.length > 0 && (
          <optgroup label={t("Countries")}>
            {options.countries.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label} ({o.count})
              </option>
            ))}
          </optgroup>
        )}
      </select>
    </label>
  );
}
