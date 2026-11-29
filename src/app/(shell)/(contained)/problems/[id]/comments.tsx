"use client";

import { useActionState, useState } from "react";
import type { CommentView } from "@/core/comments";
import { COMMENT_LIMITS } from "@/core/problem-rules";
import { primaryButton, smallButton, smallPrimaryButton } from "@/app/(shell)/(contained)/clans/button-styles";
import { formatDate } from "@/features/problems/labels";
import { Avatar } from "@/ui/avatar";
import { Textarea } from "@/ui/input";
import { addCommentAction, deleteCommentAction, editCommentAction, type CommentFormState } from "../comments-actions";
import { ReportButton } from "@/features/moderation/report-button";

const EMPTY: CommentFormState = { error: null, draft: "", attempt: 0 };

export function CommentForm({ problemId }: { problemId: string }) {
  const [state, run, pending] = useActionState(addCommentAction.bind(null, problemId), EMPTY);
  return (
    // A new key per attempt re-creates the form: cleared after posting, keeping the draft after a refusal.
    <form key={state.attempt} action={run} className="grid gap-3 border-t border-foreground/10 pt-6" noValidate>
      <label htmlFor="comment-body" className="text-sm font-semibold">
        Add a comment
      </label>
      <Textarea
        id="comment-body"
        name="body"
        rows={3}
        defaultValue={state.draft}
        maxLength={COMMENT_LIMITS.body.max}
        placeholder="Ask a question or add context."
        aria-invalid={Boolean(state.error)}
        aria-describedby={state.error ? "comment-error" : undefined}
      />
      {state.error && (
        <p id="comment-error" role="alert" className="text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}
      <div>
        <button disabled={pending} className={primaryButton}>
          Post comment
        </button>
      </div>
    </form>
  );
}

/** One comment; the commenter gets Edit and Delete. */
export function CommentItem({ comment, mine }: { comment: CommentView; mine: boolean }) {
  const [state, run, pending] = useActionState(editCommentAction.bind(null, comment.id, comment.problemId), EMPTY);
  // The page re-keys this item on a successful edit (editedAt changes), which closes the form.
  // `openedAt` remembers which attempt the form was opened at, so a refusal from an earlier
  // editing session is not shown again.
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  const editing = openedAt !== null;
  const setEditing = (on: boolean) => setOpenedAt(on ? state.attempt : null);
  const refused = editing && state.attempt > openedAt && state.error !== null;

  if (editing) {
    return (
      <li className="rounded-[20px] bg-muted/60 p-5">
        <form key={state.attempt} action={run} className="grid gap-3" noValidate>
          <label htmlFor={`edit-${comment.id}`} className="sr-only">
            Edit comment
          </label>
          <Textarea
            id={`edit-${comment.id}`}
            name="body"
            rows={3}
            defaultValue={refused ? state.draft : comment.body}
            maxLength={COMMENT_LIMITS.body.max}
            aria-invalid={refused}
            aria-describedby={refused ? `edit-error-${comment.id}` : undefined}
          />
          {refused && (
            <p id={`edit-error-${comment.id}`} role="alert" className="text-sm font-medium text-destructive">
              {state.error}
            </p>
          )}
          <div className="flex gap-2">
            <button disabled={pending} className={smallPrimaryButton}>
              Save
            </button>
            <button type="button" onClick={() => setEditing(false)} className={smallButton}>
              Cancel
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="flex gap-3 rounded-[20px] bg-muted/60 p-5">
      <Avatar src={comment.author.avatarUrl} name={comment.author.name} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] leading-relaxed break-words whitespace-pre-line">{comment.body}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
          <span>
            {comment.author.name} · {formatDate(comment.createdAt)}
            {comment.editedAt && " · edited"}
          </span>
          {!mine && <ReportButton targetType="comment" targetId={comment.id} />}
          {mine && (
            <>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className={smallButton}
                aria-label={`Edit comment: ${comment.body.slice(0, 30)}`}
              >
                Edit
              </button>
              <form
                action={deleteCommentAction.bind(null, comment.id, comment.problemId)}
                onSubmit={(e) => {
                  if (!window.confirm("Delete this comment?")) e.preventDefault();
                }}
              >
                <button className={smallButton} aria-label={`Delete comment: ${comment.body.slice(0, 30)}`}>
                  Delete
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </li>
  );
}
