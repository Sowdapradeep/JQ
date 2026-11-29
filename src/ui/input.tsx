import { cn } from "./cn";

export const fieldControl =
  "w-full min-w-0 rounded-2xl border border-foreground/15 bg-background/60 px-4 text-[15px] transition-colors outline-none placeholder:text-muted-foreground hover:border-foreground/30 focus-visible:border-brand focus-visible:bg-card focus-visible:ring-4 focus-visible:ring-brand/15 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20";

export function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        fieldControl,
        "h-12 py-2 file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-medium",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea data-slot="textarea" className={cn(fieldControl, "min-h-28 py-3 leading-relaxed", className)} {...props} />;
}

export function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
  return <select data-slot="select" className={cn(fieldControl, "h-12 py-2", className)} {...props} />;
}
