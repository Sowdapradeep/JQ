"use client";

import { useState } from "react";
import { GlobeIcon, MapPinIcon, FlagIcon } from "lucide-react";
import { COUNTRIES, PLACES, REACH_LABELS, REACHES, findCountry, type Reach } from "@/core/places";
import { cn } from "@/ui/cn";
import { T, useT } from "@/i18n/t";

const ICONS: Record<Reach, typeof GlobeIcon> = { everywhere: GlobeIcon, country: FlagIcon, place: MapPinIcon };
const HINTS: Record<Reach, string> = {
  everywhere: "It happens in every country.",
  country: "It happens across one country.",
  place: "It happens in one city or area. Only the city is shown, never an address.",
};

/** Places grouped by country, in the order of the country list. */
const PLACE_GROUPS = COUNTRIES.map((c) => ({ country: c, places: PLACES.filter((p) => p.country === c.code) })).filter((g) => g.places.length);

/**
 * "Where does this happen?": everywhere, one country, or one city. Sends `reach` plus `country`
 * or `place`; the core checks them again. Shown on the Earth view of the Universe.
 */
export function LocationField({
  initial,
  error,
  inputClass,
}: {
  initial: { reach?: string; country?: string; place?: string };
  error?: string;
  inputClass: string;
}) {
  const t = useT();
  const [reach, setReach] = useState<Reach>(REACHES.includes(initial.reach as Reach) ? (initial.reach as Reach) : "everywhere");

  return (
    <fieldset className="grid gap-3" aria-describedby={error ? "location-error" : undefined}>
      <legend className="mb-1 text-[15px] font-semibold">
        <T>Where does this happen?</T>
      </legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {REACHES.map((r) => {
          const Icon = ICONS[r];
          return (
            <label
              key={r}
              className={cn(
                "flex cursor-pointer items-center gap-2.5 rounded-2xl border px-4 py-3 text-[15px] transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                reach === r ? "border-foreground bg-foreground text-background" : "border-foreground/15 hover:border-foreground/40",
              )}
            >
              <input type="radio" name="reach" value={r} checked={reach === r} onChange={() => setReach(r)} className="sr-only" />
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <T>{REACH_LABELS[r]}</T>
            </label>
          );
        })}
      </div>
      <p className="text-sm text-muted-foreground">
        <T>{HINTS[reach]}</T>
      </p>

      {reach === "country" && (
        <>
          <label htmlFor="country" className="sr-only">
            <T>Which country?</T>
          </label>
          <select id="country" name="country" defaultValue={initial.country ?? ""} className={inputClass} aria-invalid={Boolean(error)}>
            <option value="" disabled>
              {t("Choose a country…")}
            </option>
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </>
      )}

      {reach === "place" && (
        <>
          <label htmlFor="place" className="sr-only">
            <T>Which city or area?</T>
          </label>
          <select id="place" name="place" defaultValue={initial.place ?? ""} className={inputClass} aria-invalid={Boolean(error)}>
            <option value="" disabled>
              {t("Choose a city…")}
            </option>
            {PLACE_GROUPS.map((g) => (
              <optgroup key={g.country.code} label={findCountry(g.country.code)?.name}>
                {g.places.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </>
      )}

      {error && (
        <p id="location-error" role="alert" className="text-sm font-medium text-destructive">
          <T>{error}</T>
        </p>
      )}
    </fieldset>
  );
}
