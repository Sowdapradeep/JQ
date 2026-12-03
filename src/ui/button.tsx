import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "./cn";

export const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all outline-none active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 sm:gap-2 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[clamp(0.85rem,3.6vw,1rem)] sm:[&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-xs hover:bg-primary/85",
        brand: "bg-brand text-brand-foreground shadow-xs hover:bg-brand/90",
        signal: "bg-signal text-signal-foreground shadow-xs hover:brightness-95",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/70",
        outline: "border border-input bg-card/60 hover:bg-muted",
        ghost: "hover:bg-muted",
        destructive: "bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive/90",
        link: "rounded-md text-foreground underline underline-offset-4 decoration-brand/50 hover:decoration-brand",
      },
      size: {
        sm: "h-[clamp(1.8rem,7.4vw,2rem)] gap-1.5 px-[clamp(0.625rem,2.8vw,0.875rem)] text-[clamp(0.6875rem,3vw,0.75rem)] sm:h-8 sm:px-3.5 sm:text-[13px]",
        default: "h-[clamp(2rem,8.4vw,2.25rem)] px-[clamp(0.75rem,3.4vw,1rem)] text-[clamp(0.75rem,3.2vw,0.875rem)] sm:h-10 sm:px-5 sm:text-sm",
        lg: "h-[clamp(2.25rem,9.5vw,2.625rem)] px-[clamp(1rem,4.2vw,1.375rem)] text-[clamp(0.8125rem,3.4vw,0.9375rem)] sm:h-12 sm:px-7 sm:text-base",
        icon: "size-[clamp(1.75rem,7.6vw,2.25rem)] sm:size-10",
        "icon-sm": "size-[clamp(1.6rem,6.8vw,2rem)] sm:size-8",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /** Render the child element (e.g. a Next.js <Link>) with button styles instead of a <button>. */
    asChild?: boolean;
  };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
