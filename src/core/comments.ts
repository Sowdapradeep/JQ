import { and, asc, eq, isNull, sql } from "drizzle-orm";
import type { Person } from "./clans";
import { notify, personName, problemTitle } from "./notifications";
import { schema, type Db } from "./db";
import { pgCode } from "./pg-errors";
import { COMMENT_LIMITS } from "./problem-rules";
import { isUuid } from "./problems";
import { cleanText } from "./text";
import { isSuspended, SUSPENDED_MESSAGE } from "./users";

/**
 * A comment thread per Problem, kept apart from Contributions and Solutions. Anyone signed in may
 * comment; only the commenter edits or deletes (matched on id AND author, like Problems).
 */

const { comments, users } = schema;

/** A page shows the first COMMENTS_SHOWN of the thread; older, busier threads can page later. */
export const COMMENTS_SHOWN = 200;

export type CommentView = { id: string; problemId: string; body: string; author: Person; createdAt: Date; editedAt: Date | null };
export type CommentResult = { ok: true; comment: CommentView } | { ok: false; error: string };

const toView = (r: { comment: typeof comments.$inferSelect; author: typeof users.$inferSelect }): CommentView => ({
  id: r.comment.id,
  problemId: r.comment.problemId,
  body: r.comment.body,
  author: { id: r.author.id, name: r.author.name, avatarUrl: r.author.avatarUrl },
  createdAt: r.comment.createdAt,
  editedAt: r.comment.editedAt,
});

const clean = (raw: unknown) => cleanText(raw, { max: COMMENT_LIMITS.body.max, label: "A comment" });

/** The thread, oldest first. */
export async function listComments(db: Db, problemId: string): Promise<CommentView[]> {
  if (!isUuid(problemId)) return [];
  const rows = await db
    .select({ comment: comments, author: users })
    .from(comments)
    .innerJoin(users, eq(users.id, comments.authorId))
    .where(and(eq(comments.problemId, problemId), isNull(comments.hiddenAt)))
    .orderBy(asc(comments.createdAt), asc(comments.id))
    .limit(COMMENTS_SHOWN);
  return rows.map(toView);
}

async function withAuthor(db: Db, row: typeof comments.$inferSelect): Promise<CommentResult> {
  const [author] = await db.select().from(users).where(eq(users.id, row.authorId));
  return author ? { ok: true, comment: toView({ comment: row, author }) } : { ok: false, error: "not_found" };
}

export async function addComment(db: Db, userId: string, problemId: string, rawBody: string): Promise<CommentResult> {
  const cleaned = clean(rawBody);
  if (!cleaned.ok) return cleaned;
  if (await isSuspended(db, userId)) return { ok: false, error: SUSPENDED_MESSAGE };
  if (!isUuid(problemId)) return { ok: false, error: "not_found" };
  try {
    const [row] = await db.insert(comments).values({ problemId, authorId: userId, body: cleaned.text }).returning();
    const [problem] = await db.select({ authorId: schema.problems.authorId }).from(schema.problems).where(eq(schema.problems.id, problemId));
    if (problem) {
      await notify(db, problem.authorId, {
        type: "problem_comment",
        actorId: userId,
        text: `${await personName(db, userId)} commented on “${await problemTitle(db, problemId)}”`,
        href: `/problems/${problemId}#comments-heading`,
      });
    }
    return withAuthor(db, row);
  } catch (error) {
    // The Problem does not exist (or was deleted while typing): the foreign key says so.
    if (pgCode(error) === "23503") return { ok: false, error: "not_found" };
    throw error;
  }
}

/** Only the commenter; anyone else gets the same answer as for a missing comment. */
export async function editComment(db: Db, userId: string, commentId: string, rawBody: string): Promise<CommentResult> {
  const cleaned = clean(rawBody);
  if (!cleaned.ok) return cleaned;
  if (!isUuid(commentId)) return { ok: false, error: "not_found" };
  const [row] = await db
    .update(comments)
    .set({ body: cleaned.text, editedAt: sql`now()` })
    .where(and(eq(comments.id, commentId), eq(comments.authorId, userId)))
    .returning();
  return row ? withAuthor(db, row) : { ok: false, error: "not_found" };
}

export async function deleteComment(db: Db, userId: string, commentId: string): Promise<boolean> {
  if (!isUuid(commentId)) return false;
  const removed = await db
    .delete(comments)
    .where(and(eq(comments.id, commentId), eq(comments.authorId, userId)))
    .returning({ id: comments.id });
  return removed.length > 0;
}
