import { AppShell } from "@/features/shell/app-shell";
import { NotFoundContent } from "@/features/shell/not-found-content";

/** Unknown URLs: same message as a missing Problem or Clan, inside the normal app frame. */
export default function NotFound() {
  return (
    <AppShell>
      <NotFoundContent />
    </AppShell>
  );
}
