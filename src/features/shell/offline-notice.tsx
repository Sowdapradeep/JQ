"use client";

import { useSyncExternalStore } from "react";
import { WifiOffIcon } from "lucide-react";

const subscribe = (onChange: () => void) => {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
};

/**
 * Says so when the connection drops, so a tap that can't be saved doesn't fail silently.
 * Gone again as soon as the browser is back online.
 */
export function OfflineNotice() {
  const offline = useSyncExternalStore(subscribe, () => !navigator.onLine, () => false);
  if (!offline) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-4 z-[90] mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-2 rounded-full bg-[#121110] px-4 py-2.5 text-sm font-medium text-[#f4efe9] shadow-lg ring-1 ring-white/15"
    >
      <WifiOffIcon className="size-4 shrink-0 text-[#ffb199]" aria-hidden="true" />
      You&apos;re offline. Nothing you do will be saved until you reconnect.
    </div>
  );
}
