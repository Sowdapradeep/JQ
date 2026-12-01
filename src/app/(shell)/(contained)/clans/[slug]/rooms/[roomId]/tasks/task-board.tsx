"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { TASK_LIMITS } from "@/core/clan-rules";
import type { Person } from "@/core/clans";
import { TASK_STATUSES, type TaskStatus, type TaskView } from "@/core/tasks";
import { primaryButton, smallButton, smallPrimaryButton } from "@/app/(shell)/(contained)/clans/button-styles";
import { cn } from "@/ui/cn";
import { fieldControl } from "@/ui/input";
import { boardSnapshotAction, createTaskAction, deleteTaskAction, moveTaskAction, updateTaskAction } from "@/app/(shell)/(contained)/clans/tasks-actions";

/** How often the board asks for changes made by other members. */
export const BOARD_POLL_MS = 3000;

const COLUMN_LABELS: Record<TaskStatus, string> = { todo: "To Do", doing: "Doing", done: "Done" };
const COLUMN_ACCENTS: Record<TaskStatus, { container: string; dot: string; count: string }> = {
  todo: { container: "bg-muted/70", dot: "bg-muted-foreground", count: "bg-card text-muted-foreground" },
  doing: { container: "bg-accent", dot: "bg-brand animate-pulse", count: "bg-brand text-brand-foreground" },
  done: { container: "bg-success-soft", dot: "bg-success", count: "bg-success text-white" },
};

const input = cn(fieldControl, "h-11 py-2");

type Props = { roomId: string; returnTo: string; initial: TaskView[]; members: Person[] };

export function TaskBoard({ roomId, returnTo, initial, members }: Props) {
  const [tasks, setTasks] = useState<TaskView[]>(initial);
  const [error, setError] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);
  const [busy, start] = useTransition();
  const addForm = useRef<HTMLFormElement>(null);

  // Poll for other members' changes; replace the board only when something differs.
  const snapshot = useRef(JSON.stringify(initial));
  useEffect(() => {
    let stopped = false;
    const tick = async () => {
      try {
        const fresh = await boardSnapshotAction(roomId, returnTo);
        if (stopped || !fresh) return;
        const json = JSON.stringify(fresh);
        if (json !== snapshot.current) {
          snapshot.current = json;
          setTasks(fresh);
        }
      } catch {
        // Offline for a moment; the next tick tries again.
      }
    };
    const timer = setInterval(tick, BOARD_POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [roomId, returnTo]);

  // Functional updaters: a poll result that lands while an action is in flight is never overwritten.
  const apply = (change: (current: TaskView[]) => TaskView[]) =>
    setTasks((current) => {
      const next = change(current);
      snapshot.current = JSON.stringify(next);
      return next;
    });
  const upsert = (task: TaskView) =>
    apply((current) => (current.some((t) => t.id === task.id) ? current.map((t) => (t.id === task.id ? task : t)) : [...current, task]));

  const add = (form: HTMLFormElement) => {
    const fd = new FormData(form);
    start(async () => {
      const result = await createTaskAction(roomId, returnTo, {
        title: String(fd.get("title") ?? ""),
        assigneeId: String(fd.get("assigneeId") ?? "") || null,
      });
      if (!result.ok) return setError(result.error);
      setError(null);
      upsert(result.task);
      form.reset();
    });
  };

  const move = (task: TaskView, status: TaskStatus) =>
    start(async () => {
      if (task.status === status) return;
      const result = await moveTaskAction(task.id, returnTo, status);
      if (!result.ok) return setError(result.error === "not_found" ? "That task is gone." : result.error);
      upsert(result.task);
    });

  const remove = (task: TaskView) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    start(async () => {
      const result = await deleteTaskAction(task.id, returnTo);
      if (!result.ok) return setError("That task is gone.");
      apply((current) => current.filter((t) => t.id !== task.id));
    });
  };

  const save = (task: TaskView, form: HTMLFormElement, done: () => void) => {
    const fd = new FormData(form);
    start(async () => {
      const result = await updateTaskAction(task.id, returnTo, {
        title: String(fd.get("title") ?? ""),
        assigneeId: String(fd.get("assigneeId") ?? "") || null,
      });
      if (!result.ok) return setError(result.error);
      setError(null);
      upsert(result.task);
      done();
    });
  };

  return (
    <div className="space-y-5">
      <form
        ref={addForm}
        onSubmit={(e) => {
          e.preventDefault();
          add(e.currentTarget);
        }}
        className="flex flex-wrap items-end gap-3 rounded-[28px] border border-foreground/10 bg-card p-5 shadow-[0_1px_0_rgba(0,0,0,0.04),0_18px_40px_-28px_rgba(0,0,0,0.35)] sm:p-6"
        noValidate
      >
        <div className="min-w-48 flex-1 space-y-1.5">
          <label htmlFor="new-title" className="block text-sm font-semibold">
            New task
          </label>
          <input id="new-title" name="title" maxLength={TASK_LIMITS.title.max} placeholder="What needs doing?" className={`${input} w-full`} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="new-assignee" className="block text-sm font-semibold">
            Assign to
          </label>
          <AssigneeSelect id="new-assignee" members={members} />
        </div>
        <button disabled={busy} className={primaryButton}>
          Add task
        </button>
      </form>

      {error && (
        <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}

      <div className="grid gap-5 md:grid-cols-3">
        {TASK_STATUSES.map((status, i) => {
          const accent = COLUMN_ACCENTS[status];
          const colTasks = tasks.filter((t) => t.status === status);
          const isOver = dragOverCol === status;

          return (
            <section
              key={status}
              aria-labelledby={`col-${status}`}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverCol !== status) setDragOverCol(status);
              }}
              onDragLeave={() => {
                if (dragOverCol === status) setDragOverCol(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverCol(null);
                const id = e.dataTransfer.getData("text/plain") || draggingId;
                setDraggingId(null);
                const dropped = tasks.find((t) => t.id === id);
                if (dropped) move(dropped, status);
              }}
              className={cn(
                "flex min-h-[260px] flex-col gap-3 rounded-[24px] p-4 transition-all",
                accent.container,
                isOver && "ring-2 ring-brand ring-offset-2 ring-offset-background",
              )}
            >
              <div className="flex items-center justify-between px-1">
                <h2 id={`col-${status}`} className="flex items-center gap-2 font-display text-lg font-black tracking-tight">
                  <span className={`h-2 w-2 rounded-full ${accent.dot}`} />
                  <span>{COLUMN_LABELS[status]}</span>
                </h2>
                <span className={cn("flex size-7 items-center justify-center rounded-full font-mono text-[11px] font-bold tabular-nums", accent.count)}>
                  {colTasks.length}
                </span>
              </div>

              <ul aria-label={COLUMN_LABELS[status]} className="flex flex-1 flex-col gap-2.5">
                {colTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    members={members}
                    busy={busy}
                    dragging={draggingId === task.id}
                    onDragStart={() => setDraggingId(task.id)}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDragOverCol(null);
                    }}
                    onBack={i > 0 ? () => move(task, TASK_STATUSES[i - 1]) : undefined}
                    onForward={i < TASK_STATUSES.length - 1 ? () => move(task, TASK_STATUSES[i + 1]) : undefined}
                    onDelete={() => remove(task)}
                    onSave={(form, done) => save(task, form, done)}
                  />
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function AssigneeSelect({ id, members, defaultValue = "" }: { id: string; members: Person[]; defaultValue?: string }) {
  return (
    <select id={id} name="assigneeId" defaultValue={defaultValue} className={input}>
      <option value="">Nobody yet</option>
      {members.map((m) => (
        <option key={m.id} value={m.id}>
          {m.name}
        </option>
      ))}
    </select>
  );
}

function TaskCard({
  task,
  members,
  busy,
  dragging,
  onDragStart,
  onDragEnd,
  onBack,
  onForward,
  onDelete,
  onSave,
}: {
  task: TaskView;
  members: Person[];
  busy: boolean;
  dragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onBack?: () => void;
  onForward?: () => void;
  onDelete: () => void;
  onSave: (form: HTMLFormElement, done: () => void) => void;
}) {
  const [editing, setEditing] = useState(false);
  const small = smallButton;

  if (editing) {
    return (
      <li className="rounded-[18px] bg-card p-3.5 shadow-sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave(e.currentTarget, () => setEditing(false));
          }}
          className="space-y-2"
          noValidate
        >
          <label htmlFor={`title-${task.id}`} className="sr-only">
            Title
          </label>
          <input id={`title-${task.id}`} name="title" defaultValue={task.title} maxLength={TASK_LIMITS.title.max} className={`${input} w-full`} />
          <label htmlFor={`assignee-${task.id}`} className="sr-only">
            Assign to
          </label>
          <AssigneeSelect id={`assignee-${task.id}`} members={members} defaultValue={task.assignee?.id ?? ""} />
          <div className="flex gap-2">
            <button disabled={busy} className={smallPrimaryButton}>
              Save
            </button>
            <button type="button" onClick={() => setEditing(false)} className={small}>
              Cancel
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li
      draggable={!busy}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className={cn(
        "cursor-grab space-y-3 rounded-[18px] bg-card p-4 shadow-[0_10px_24px_-18px_rgba(0,0,0,0.45)] transition-all hover:-translate-y-0.5 active:cursor-grabbing",
        dragging && "scale-[0.98] opacity-50 ring-2 ring-brand",
      )}
    >
      <p className="font-display text-[17px] leading-snug font-extrabold tracking-tight">{task.title}</p>
      <p className="font-mono text-[11px] text-muted-foreground">
        {task.assignee ? `Assigned to ${task.assignee.name}` : "Not assigned"}
      </p>
      <div className="flex flex-wrap gap-1.5 border-t border-foreground/10 pt-3">
        {onBack && (
          <button type="button" disabled={busy} onClick={onBack} className={small} aria-label={`Move "${task.title}" back`}>
            ←
          </button>
        )}
        {onForward && (
          <button type="button" disabled={busy} onClick={onForward} className={small} aria-label={`Move "${task.title}" forward`}>
            →
          </button>
        )}
        <button type="button" onClick={() => setEditing(true)} className={small} aria-label={`Edit "${task.title}"`}>
          Edit
        </button>
        <button type="button" disabled={busy} onClick={onDelete} className={small} aria-label={`Delete "${task.title}"`}>
          Delete
        </button>
      </div>
    </li>
  );
}
