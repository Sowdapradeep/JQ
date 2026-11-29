import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { FILE_LIMITS } from "@/core/file-rules";
import { checkFile } from "@/core/files";
import { addSolutionFile } from "@/core/solutions";
import { requireUser } from "@/server/auth";
import { siteOrigin } from "@/server/auth-config";
import { getDb } from "@/server/db";
import { getStorage } from "@/server/storage";

const MAX_REQUEST_BYTES = FILE_LIMITS.maxBytes + 64 * 1024;

/**
 * The author attaches a file to their Solution (plain multipart form). Size/type check → store
 * bytes under a fresh key → record; the bytes are deleted again if recording is refused.
 */
export async function POST(request: NextRequest, { params }: RouteContext<"/problems/[id]/solutions/[solutionId]/files/upload">) {
  const { id, solutionId } = await params;
  const page = `/problems/${id}`;
  const back = (code?: string) =>
    NextResponse.redirect(new URL(`${page}${code ? `?solutionFileError=${code}` : ""}#solution-${solutionId}`, siteOrigin(request.nextUrl.origin)), 303);

  const user = await requireUser(page);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_REQUEST_BYTES) return back("size");
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return back("choose");
  const checked = checkFile({ name: file.name, contentType: file.type, size: file.size });
  if (!checked.ok) return back(checked.code);

  const storageKey = `solutions/${solutionId}/${randomUUID()}-${checked.value.name.replace(/[^A-Za-z0-9._-]+/g, "_")}`;
  const storage = getStorage();
  await storage.put(storageKey, new Uint8Array(await file.arrayBuffer()), checked.value.contentType);
  const result = await addSolutionFile(await getDb(), user.id, solutionId, { ...checked.value, storageKey });
  if (!result.ok) {
    await storage.remove(storageKey).catch((error) => console.error("Could not delete stored bytes", storageKey, error));
    return back(result.error === "limit" ? "limit" : "author");
  }
  return back();
}
