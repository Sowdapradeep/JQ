import { and, asc, count, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { schema, type Db } from "./db";
import type { ProblemView } from "./problems";

export type FeedAuthorMeta = {
  profession: string | null;
  city: string | null;
  country: string | null;
  verified: boolean;
};

export type FeedCommentPreview = {
  id: string;
  body: string;
  createdAt: Date;
  author: {
    id: string;
    name: string;
    username: string | null;
    avatarUrl: string | null;
  };
};

export type FeedImageAttachment = {
  id: string;
  name: string;
  href: string;
};

export type FeedLinkAttachment = {
  id: string;
  name: string;
  url: string;
};

export type FeedPostView = {
  problem: ProblemView;
  authorMeta: FeedAuthorMeta;
  images: FeedImageAttachment[];
  links: FeedLinkAttachment[];
  filesCount: number;
  commentCount: number;
  recentComments: FeedCommentPreview[];
  solutionCount: number;
  viewerFaced: boolean;
  reasons: string[];
};

const PREVIEW_COMMENTS_PER_POST = 3;

/**
 * Enriches a page of Problems with social-feed context (author bio bits, attachments,
 * solution/comment counts, recent comments, and whether the viewer already clicked "I face this too")
 * in a fixed batch of parallel queries.
 */
export async function enrichProblemsForFeed(
  db: Db,
  problems: ProblemView[],
  viewerId: string | null,
  options?: { reasonsByProblem?: Map<string, string[]> },
): Promise<FeedPostView[]> {
  if (problems.length === 0) return [];

  const problemIds = problems.map((p) => p.id);
  const authorIds = Array.from(new Set(problems.map((p) => p.author.id)));

  const rankedComments = db
    .select({
      id: schema.comments.id,
      problemId: schema.comments.problemId,
      body: schema.comments.body,
      createdAt: schema.comments.createdAt,
      authorId: schema.comments.authorId,
      authorName: schema.users.name,
      authorUsername: schema.users.username,
      authorAvatarUrl: schema.users.avatarUrl,
      rn: sql<number>`row_number() over (partition by ${schema.comments.problemId} order by ${schema.comments.createdAt} desc, ${schema.comments.id} desc)`.as("rn"),
    })
    .from(schema.comments)
    .innerJoin(schema.users, eq(schema.users.id, schema.comments.authorId))
    .where(and(inArray(schema.comments.problemId, problemIds), isNull(schema.comments.hiddenAt)))
    .as("ranked_comments");

  const [authorRows, attachmentRows, commentCounts, recentCommentRows, solutionCounts, viewerContributions] = await Promise.all([
    db
      .select({
        id: schema.users.id,
        profession: schema.users.profession,
        city: schema.users.city,
        country: schema.users.country,
        verifiedAt: schema.users.verifiedAt,
      })
      .from(schema.users)
      .where(inArray(schema.users.id, authorIds)),
    db
      .select({
        id: schema.problemAttachments.id,
        problemId: schema.problemAttachments.problemId,
        kind: schema.problemAttachments.kind,
        name: schema.problemAttachments.name,
        url: schema.problemAttachments.url,
        contentType: schema.problemAttachments.contentType,
      })
      .from(schema.problemAttachments)
      .where(inArray(schema.problemAttachments.problemId, problemIds))
      .orderBy(asc(schema.problemAttachments.createdAt)),
    db
      .select({ problemId: schema.comments.problemId, n: count() })
      .from(schema.comments)
      .where(and(inArray(schema.comments.problemId, problemIds), isNull(schema.comments.hiddenAt)))
      .groupBy(schema.comments.problemId),
    db
      .select({
        id: rankedComments.id,
        problemId: rankedComments.problemId,
        body: rankedComments.body,
        createdAt: rankedComments.createdAt,
        authorId: rankedComments.authorId,
        authorName: rankedComments.authorName,
        authorUsername: rankedComments.authorUsername,
        authorAvatarUrl: rankedComments.authorAvatarUrl,
      })
      .from(rankedComments)
      .where(sql`${rankedComments.rn} <= ${PREVIEW_COMMENTS_PER_POST}`)
      .orderBy(asc(rankedComments.createdAt), desc(rankedComments.id)),
    db
      .select({ problemId: schema.solutions.problemId, n: count() })
      .from(schema.solutions)
      .where(and(inArray(schema.solutions.problemId, problemIds), isNull(schema.solutions.hiddenAt)))
      .groupBy(schema.solutions.problemId),
    viewerId
      ? db
          .select({ problemId: schema.contributions.problemId })
          .from(schema.contributions)
          .where(and(eq(schema.contributions.userId, viewerId), inArray(schema.contributions.problemId, problemIds)))
      : Promise.resolve([]),
  ]);

  const authorMetaById = new Map<string, FeedAuthorMeta>(
    authorRows.map((a) => [
      a.id,
      {
        profession: a.profession ?? null,
        city: a.city ?? null,
        country: a.country ?? null,
        verified: Boolean(a.verifiedAt),
      },
    ]),
  );

  const imagesByProblem = new Map<string, FeedImageAttachment[]>();
  const linksByProblem = new Map<string, FeedLinkAttachment[]>();
  const filesCountByProblem = new Map<string, number>();

  for (const att of attachmentRows) {
    if (att.kind === "file" && att.contentType?.startsWith("image/")) {
      const list = imagesByProblem.get(att.problemId) ?? [];
      list.push({
        id: att.id,
        name: att.name,
        href: `/problems/${att.problemId}/attachments/${att.id}`,
      });
      imagesByProblem.set(att.problemId, list);
    } else if (att.kind === "link" && att.url) {
      const list = linksByProblem.get(att.problemId) ?? [];
      list.push({ id: att.id, name: att.name, url: att.url });
      linksByProblem.set(att.problemId, list);
    } else if (att.kind === "file") {
      filesCountByProblem.set(att.problemId, (filesCountByProblem.get(att.problemId) ?? 0) + 1);
    }
  }

  const commentCountByProblem = new Map(commentCounts.map((c) => [c.problemId, Number(c.n)]));
  const solutionCountByProblem = new Map(solutionCounts.map((s) => [s.problemId, Number(s.n)]));
  const viewerFacedSet = new Set(viewerContributions.map((c) => c.problemId));

  const recentCommentsByProblem = new Map<string, FeedCommentPreview[]>();
  for (const c of recentCommentRows) {
    const list = recentCommentsByProblem.get(c.problemId) ?? [];
    list.push({
      id: c.id,
      body: c.body,
      createdAt: c.createdAt,
      author: {
        id: c.authorId,
        name: c.authorName,
        username: c.authorUsername,
        avatarUrl: c.authorAvatarUrl,
      },
    });
    recentCommentsByProblem.set(c.problemId, list);
  }

  return problems.map((problem) => ({
    problem,
    authorMeta: authorMetaById.get(problem.author.id) ?? {
      profession: null,
      city: null,
      country: null,
      verified: false,
    },
    images: imagesByProblem.get(problem.id) ?? [],
    links: linksByProblem.get(problem.id) ?? [],
    filesCount: filesCountByProblem.get(problem.id) ?? 0,
    commentCount: commentCountByProblem.get(problem.id) ?? 0,
    recentComments: recentCommentsByProblem.get(problem.id) ?? [],
    solutionCount: solutionCountByProblem.get(problem.id) ?? 0,
    viewerFaced: viewerFacedSet.has(problem.id),
    reasons: options?.reasonsByProblem?.get(problem.id) ?? [],
  }));
}
