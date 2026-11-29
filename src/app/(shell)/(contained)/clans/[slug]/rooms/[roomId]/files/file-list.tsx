"use client";

import { useActionState } from "react";
import type { FileView } from "@/core/files";
import { smallButton } from "@/app/(shell)/(contained)/clans/button-styles";
import { removeFileAction } from "@/app/(shell)/(contained)/clans/files-actions";

export function DeleteFileButton({ file, returnTo }: { file: FileView; returnTo: string }) {
  const [state, run, pending] = useActionState(removeFileAction.bind(null, file.id, returnTo), { error: null });
  return (
    <form
      action={run}
      onSubmit={(e) => {
        if (!window.confirm(`Delete "${file.name}"?`)) e.preventDefault();
      }}
      className="inline-flex flex-col items-end gap-1"
    >
      <button disabled={pending} className={smallButton} aria-label={`Delete "${file.name}"`}>
        Delete
      </button>
      {state.error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
