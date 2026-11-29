"use server";

import { createTask, deleteTask, listTasks, moveTask, updateTask, type TaskInput, type TaskResult, type TaskStatus, type TaskView } from "@/core/tasks";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";

export async function createTaskAction(roomId: string, returnTo: string, input: TaskInput): Promise<TaskResult> {
  const user = await requireUser(returnTo);
  return createTask(await getDb(), user.id, roomId, input);
}

export async function updateTaskAction(taskId: string, returnTo: string, input: TaskInput): Promise<TaskResult> {
  const user = await requireUser(returnTo);
  return updateTask(await getDb(), user.id, taskId, input);
}

export async function moveTaskAction(taskId: string, returnTo: string, status: TaskStatus): Promise<TaskResult> {
  const user = await requireUser(returnTo);
  return moveTask(await getDb(), user.id, taskId, status);
}

export async function deleteTaskAction(taskId: string, returnTo: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireUser(returnTo);
  return deleteTask(await getDb(), user.id, taskId);
}

/** Live updates: the whole board (boards are small). Null means the caller lost access. */
export async function boardSnapshotAction(roomId: string, returnTo: string): Promise<TaskView[] | null> {
  const user = await requireUser(returnTo);
  return listTasks(await getDb(), user.id, roomId);
}
