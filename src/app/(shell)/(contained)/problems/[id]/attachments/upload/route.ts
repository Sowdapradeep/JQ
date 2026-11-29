import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { addFileAttachment, ATTACHMENT_LIMITS } from "@/core/attachments";
import { FILE_LIMITS, type FileErrorCode } from "@/core/file-rules";
import { checkFile } from "@/core/files";
import { getProblem } from "@/core/problems";
import { requireUser } from "@/server/auth";
import { siteOrigin } from "@/server/auth-config";
import { getDb } from "@/server/db";
import { getStorage } from "@/server/storage";

/** Multipart framing is small; anything far beyond the file limit is refused before it is read. */
const MAX_REQUEST_BYTES = FILE_LIMITS.maxBytes + 64 * 1024;

/** Codes the edit page turns into sentences (see ATTACHMENT_ERRORS there). */
export type AttachmentErrorCode = FileErrorCode | "author" | "limit";

/**
 * Upload evidence to a Problem (plain multipart form, so no server-action body limit).
 * Author check → size/type check → store bytes under a fresh key → record; delete the bytes if recording fails.
 */
export async function POST(request: NextRequest, { params }: RouteContext<"/problems/[id]/attachments/upload">) {
  const { id } = await params;
  const editPage = `/problems/${id}/edit`;
  const back = (code?: AttachmentErrorCode) =>
    NextResponse.redirect(new URL(`${editPage}${code ? `?error=${code}` : ""}#attachments`, siteOrigin(request.nextUrl.origin)), 303);

  const user = await requireUser(editPage);
  const db = await getDb();
  const problem = await getProblem(db, id);
  if (!problem || problem.author.id !== user.id) return back("author");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_REQUEST_BYTES) return back("size");

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return back("choose");
  const checked = checkFile({ name: file.name, contentType: file.type, size: file.size });
  if (!checked.ok) return back(checked.code);

  const safeName = checked.value.name.replace(/[^A-Za-z0-9._-]+/g, "_");
  const storageKey = `problems/${id}/${randomUUID()}-${safeName}`;
  const storage = getStorage();
  await storage.put(storageKey, new Uint8Array(await file.arrayBuffer()), checked.value.contentType);

  const result = await addFileAttachment(db, user.id, id, { ...checked.value, storageKey });
  if (!result.ok) {
    await storage.remove(storageKey).catch((error) => console.error("Could not delete stored bytes", storageKey, error));
    return back(result.error.startsWith(`A Problem can have at most ${ATTACHMENT_LIMITS.perProblem}`) ? "limit" : "author");
  }
  return back();
}
