import { cn } from "@/ui/cn";

/** The content column under a hero: the site's max width with comfortable side padding. */
export function PageBody({ children, className, narrow }: { children: React.ReactNode; className?: string; narrow?: boolean }) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-[clamp(0.625rem,3.4vw,1.5rem)] py-[clamp(1.25rem,5vw,3rem)] lg:px-8 lg:py-16",
        narrow ? "max-w-3xl" : "max-w-6xl",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** The site's card: big radius, soft long shadow. `tone="night"` is the dark tile used for calls to action. */
export function Panel({
  children,
  className,
  tone = "card",
  as: Tag = "section",
  ...props
}: {
  children: React.ReactNode;
  className?: string;
  tone?: "card" | "night" | "accent";
  as?: "section" | "div" | "aside" | "form" | "article";
} & Omit<React.HTMLAttributes<HTMLElement>, "className" | "children">) {
  return (
    <Tag
      className={cn(
        "rounded-[clamp(1.125rem,4.5vw,1.75rem)] p-[clamp(0.875rem,3.8vw,2rem)]",
        tone === "card" && "border border-foreground/10 bg-card shadow-[0_1px_0_rgba(0,0,0,0.04),0_18px_40px_-28px_rgba(0,0,0,0.35)]",
        tone === "night" && "bg-[#121110] text-[#f4efe9] dark:ring-1 dark:ring-white/10",
        tone === "accent" && "bg-accent text-accent-foreground",
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

/** A section heading inside a page: display face, tight, a size that leaves the hero in charge. */
export function SectionHeading({
  children,
  id,
  className,
  as: Tag = "h2",
}: {
  children: React.ReactNode;
  id?: string;
  className?: string;
  as?: "h2" | "h3" | "legend";
}) {
  return (
    <Tag id={id} className={cn("font-display text-[clamp(1.35rem,5vw,2.2rem)] leading-none font-black tracking-tight", className)}>
      {children}
    </Tag>
  );
}

/** Small mono label above a group of facts. */
export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase", className)}>{children}</p>;
}
