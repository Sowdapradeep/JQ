import { SparklesIcon } from "lucide-react";
import { SITE } from "./site";

export function Wordmark() {
  return (
    <span className="flex items-center gap-2">
      <span className="flex size-7 items-center justify-center rounded-full bg-brand text-brand-foreground">
        <SparklesIcon className="size-4" />
      </span>
      <span className="font-display text-[17px] font-extrabold tracking-tight lowercase">{SITE.name}</span>
    </span>
  );
}
