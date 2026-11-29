import { cn } from "@/ui/cn";

/** A round picture, or the first letter of the name when there is none. */
export function Avatar({ name, url, size = "md", className }: { name: string; url: string | null; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  const px = { sm: "size-8 text-xs", md: "size-12 text-base", lg: "size-16 text-2xl", xl: "size-24 text-4xl sm:size-28" }[size];
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element -- avatars come from many hosts
    return <img src={url} alt="" className={cn(px, "shrink-0 rounded-full object-cover ring-2 ring-current/15", className)} />;
  }
  return (
    <div
      aria-hidden
      className={cn(px, "flex shrink-0 items-center justify-center rounded-full bg-signal font-display font-black text-[#121110] ring-2 ring-current/15", className)}
    >
      {name.charAt(0).toUpperCase()}
    </div>
  );
}
