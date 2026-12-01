"use client";

import { useEffect } from "react";

/**
 * "Your problem is live" right after posting. The page arrives as /problems/<id>?posted=1; the
 * marker is removed from the address at once, so a copied or shared link is always clean and a
 * reload doesn't show the note again.
 */
export function PostedNote({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Posted: the draft kept on this device while writing it is no longer needed.
    try {
      localStorage.removeItem("cx-draft:new-problem");
    } catch {
      // Storage blocked: nothing to clear.
    }
    const url = new URL(window.location.href);
    if (url.searchParams.has("posted")) {
      url.searchParams.delete("posted");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }
  }, []);
  return (
    <div role="status" className="rounded-[24px] border border-success/25 bg-success-soft p-6 text-success">
      {children}
    </div>
  );
}
