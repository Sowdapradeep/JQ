import { ViewTransition } from "react";

/**
 * Page content fades/rises in on navigation (see ::view-transition-*(.page-in/.page-out) in
 * globals.css). Used from route-group templates, which remount on every navigation so enter/exit
 * fire. Suspense reveals and refreshes don't animate (default="none"). Browsers without the View
 * Transitions API simply navigate normally.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      {children}
    </ViewTransition>
  );
}
