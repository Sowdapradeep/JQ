import { T } from "@/i18n/t";
import { cn } from "./cn";

/** The title block at the top of a page: heading, optional description, and actions on the right. */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="grid gap-1.5">
        <h1 className="font-display text-3xl font-black tracking-tight text-balance sm:text-4xl">{title}</h1>
        {description && <p className="max-w-2xl text-[15px] text-muted-foreground text-pretty">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Shown when a list has nothing in it yet: what will appear here, and the next thing to do. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-4 rounded-[28px] border-2 border-dashed border-foreground/15 px-6 py-16 text-center",
        className,
      )}
    >
      {icon && (
        <div className="flex size-14 -rotate-6 items-center justify-center rounded-full bg-signal text-signal-foreground shadow-[0_10px_30px_-12px_rgba(255,214,10,0.9)] [&_svg]:size-6">
          {icon}
        </div>
      )}
      <div className="grid gap-1.5">
        <p className="font-display text-xl font-extrabold tracking-tight text-balance">
          {typeof title === "string" ? <T>{title}</T> : title}
        </p>
        {description && (
          <p className="mx-auto max-w-sm text-[15px] text-muted-foreground">
            {typeof description === "string" ? <T>{description}</T> : description}
          </p>
        )}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
