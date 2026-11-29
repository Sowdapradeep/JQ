"use client";

import { Accordion as AccordionPrimitive } from "radix-ui";
import { PlusIcon } from "lucide-react";
import { cn } from "./cn";

/** Accessible accordion (Radix): proper button/region roles, aria-expanded, arrow-key support. */
export const Accordion = AccordionPrimitive.Root;

export function AccordionItem({ className, ...props }: React.ComponentProps<typeof AccordionPrimitive.Item>) {
  return <AccordionPrimitive.Item className={cn("border-b border-current/15", className)} {...props} />;
}

export function AccordionTrigger({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        className={cn(
          "group flex flex-1 cursor-pointer items-center justify-between gap-6 py-6 text-left font-display text-xl font-extrabold tracking-tight outline-none focus-visible:underline sm:text-2xl",
          className,
        )}
        {...props}
      >
        {children}
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-current/20 transition-all duration-300 group-hover:bg-signal group-hover:text-signal-foreground group-data-[state=open]:rotate-45 group-data-[state=open]:bg-signal group-data-[state=open]:text-signal-foreground">
          <PlusIcon className="size-5" aria-hidden="true" />
        </span>
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

export function AccordionContent({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Content>) {
  return (
    <AccordionPrimitive.Content
      className="overflow-hidden data-[state=closed]:animate-[accordion-up_250ms_ease-out] data-[state=open]:animate-[accordion-down_300ms_cubic-bezier(0.16,1,0.3,1)]"
      {...props}
    >
      <div className={cn("max-w-2xl pb-6 text-[17px] leading-relaxed opacity-75", className)}>{children}</div>
    </AccordionPrimitive.Content>
  );
}
