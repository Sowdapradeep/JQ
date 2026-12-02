import { T } from "@/i18n/t";
import { cn } from "@/ui/cn";

/**
 * An endless uppercase ticker. The words are rendered twice and the strip slides by exactly half its
 * width, so the loop is seamless. The second copy is hidden from screen readers.
 */
export function Ticker({ items, className }: { items: string[]; className?: string }) {
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {items.map((item) => (
        <li key={item} className="flex items-center">
          <span className="px-6 font-mono text-sm font-medium tracking-[0.12em] whitespace-nowrap uppercase">
            <T>{item}</T>
          </span>
          <span className="size-2 rounded-full bg-brand" aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className={cn("group flex overflow-hidden py-4 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]", className)}>
      <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused]">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
