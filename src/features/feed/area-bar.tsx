import { areaName, areaValue, type Area } from "@/core/places";
import { cachedAreaOptions } from "@/server/cached";
import { AreaPicker } from "./area-picker";

/** "Problems in: …" plus, when a place is chosen, what the list now includes. */
export async function AreaBar({ area, basePath }: { area: Area; basePath: string }) {
  const options = await cachedAreaOptions();
  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
      <AreaPicker value={areaValue(area)} basePath={basePath} options={options} />
      {area.kind === "place" && (
        <p className="text-sm text-muted-foreground">
          Problems in {area.place.name}, and ones across all of {area.country.name}.
        </p>
      )}
    </div>
  );
}

/** Empty-list wording for a filtered feed. */
export const emptyIn = (area: Area, fallback: string) =>
  area.kind === "anywhere" ? fallback : `No problems in ${areaName(area)} here yet. Try another place, or post the first one.`;
