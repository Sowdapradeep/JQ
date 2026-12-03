import { SparklesIcon } from "lucide-react";
import { SITE } from "./site";

export function Wordmark() {
  return (
    <span className="flex min-w-0 items-center gap-[clamp(0.25rem,1vw,0.5rem)] sm:gap-2">
      <span className="flex size-[clamp(1.375rem,6vw,1.625rem)] shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground sm:size-7">
        <SparklesIcon className="size-[clamp(0.75rem,3.2vw,0.95rem)] sm:size-4" />
      </span>
      <span className="truncate font-display text-[clamp(0.72rem,3.6vw,0.9375rem)] font-extrabold tracking-tight lowercase sm:text-[17px]">
        {SITE.name}
      </span>
    </span>
  );
}
