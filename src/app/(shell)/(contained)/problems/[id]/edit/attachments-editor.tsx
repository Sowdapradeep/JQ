"use client";

import { useActionState } from "react";
import { LinkIcon, UploadIcon } from "lucide-react";
import type { AttachmentView } from "@/core/attachments";
import { ATTACHMENT_LIMITS } from "@/core/attachments";
import { ACCEPT_FILE_TYPES, FILE_LIMITS } from "@/core/file-rules";
import { primaryButton, smallButton } from "@/app/(shell)/(contained)/clans/button-styles";
import { addLinkAction, removeAttachmentAction } from "../../attachments-actions";
import { formCard, input } from "../../problem-form";

/** The author's attachment controls: current list with Remove, add a link, upload a file. */
export function AttachmentsEditor({
  problemId,
  attachments,
  uploadError,
}: {
  problemId: string;
  attachments: AttachmentView[];
  uploadError: string | null;
}) {
  const [state, addLink, pending] = useActionState(addLinkAction.bind(null, problemId), { error: null, url: "", label: "", attempt: 0 });
  const full = attachments.length >= ATTACHMENT_LIMITS.perProblem;

  return (
    <section id="attachments" aria-labelledby="attachments-heading" className={formCard}>
      <div>
        <h2 id="attachments-heading" className="font-display text-[clamp(1.6rem,3vw,2.2rem)] leading-none font-black tracking-tight">
          Attachments
        </h2>
        <p className="mt-2 text-[15px] text-muted-foreground">
          Screenshots, documents and links that show the problem. Up to {ATTACHMENT_LIMITS.perProblem}.
        </p>
      </div>

      {attachments.length > 0 && (
        <ul aria-label="Attachments" className="grid gap-2">
          {attachments.map((a) => (
            <li key={a.id} className="flex items-center gap-3 rounded-2xl bg-muted/60 px-4 py-3">
              <span className="rounded-full bg-card px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                {a.kind}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{a.name}</span>
              <form
                action={removeAttachmentAction.bind(null, a.id, problemId)}
                onSubmit={(e) => {
                  if (!window.confirm(`Remove "${a.name}"?`)) e.preventDefault();
                }}
              >
                <button className={smallButton} aria-label={`Remove "${a.name}"`}>
                  Remove
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}

      {full ? (
        <p className="text-[15px] text-muted-foreground">This Problem has the maximum number of attachments. Remove one to add another.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <form key={state.attempt} action={addLink} className="grid content-start gap-3 rounded-[22px] bg-muted/60 p-5" noValidate>
            <p className="flex items-center gap-2 font-semibold">
              <LinkIcon className="size-4 text-brand" aria-hidden="true" />
              <span>Add a link</span>
            </p>
            <div className="grid gap-1.5">
              <label htmlFor="link-url" className="text-sm text-muted-foreground">
                Address (https://…)
              </label>
              <input
                id="link-url"
                name="url"
                type="url"
                defaultValue={state.url}
                className={input}
                aria-invalid={Boolean(state.error)}
                aria-describedby={state.error ? "link-error" : undefined}
              />
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="link-label" className="text-sm text-muted-foreground">
                Label (optional)
              </label>
              <input id="link-label" name="label" defaultValue={state.label} maxLength={ATTACHMENT_LIMITS.label.max} className={input} />
            </div>
            {state.error && (
              <p id="link-error" role="alert" className="text-sm font-medium text-destructive">
                {state.error}
              </p>
            )}
            <div>
              <button disabled={pending} className={primaryButton}>
                Add link
              </button>
            </div>
          </form>

          <form
            action={`/problems/${problemId}/attachments/upload`}
            method="post"
            encType="multipart/form-data"
            className="grid content-start gap-3 rounded-[22px] border-2 border-dashed border-foreground/15 p-5"
          >
            <p className="flex items-center gap-2 font-semibold">
              <UploadIcon className="size-4 text-brand" aria-hidden="true" />
              <span>Upload a file</span>
            </p>
            <label htmlFor="attachment-file" className="text-sm leading-relaxed text-muted-foreground">
              Image, PDF, text, CSV or Office document, up to {FILE_LIMITS.maxBytes / 1024 / 1024} MB
            </label>
            <input
              id="attachment-file"
              name="file"
              type="file"
              required
              accept={ACCEPT_FILE_TYPES}
              className="block w-full text-sm text-muted-foreground file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-foreground file:px-4 file:py-2 file:text-sm file:font-medium file:text-background"
            />
            {uploadError && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {uploadError}
              </p>
            )}
            <div>
              <button className={primaryButton}>Upload</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
