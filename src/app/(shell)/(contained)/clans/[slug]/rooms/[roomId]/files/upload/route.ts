import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { FILE_LIMITS, type FileErrorCode } from "@/core/file-rules";
import { addFile, checkFile } from "@/core/files";
import { memberRoom } from "@/core/rooms";
import { requireUser } from "@/server/auth";
import { siteOrigin } from "@/server/auth-config";
import { getDb } from "@/server/db";
import { getStorage } from "@/server/storage";

/** Multipart framing is small; anything far beyond the file limit is refused before it is read. */
const MAX_REQUEST_BYTES = FILE_LIMITS.maxBytes + 64 * 1024;

/**
 * Upload (a plain multipart form, so there is no server-action body limit).
 * Check membership and the file's size/type → store the bytes under a fresh key → record it;
 * if recording fails, delete the bytes. Refusals go back to the page as a short code.
 */
export async function POST(request: NextRequest, { params }: RouteContext<"/clans/[slug]/rooms/[roomId]/files/upload">) {
  const { slug, roomId } = await params;
  const here = `/clans/${slug}/rooms/${roomId}/files`;
  const back = (code?: FileErrorCode) =>
    NextResponse.redirect(new URL(code ? `${here}?error=${code}` : here, siteOrigin(request.nextUrl.origin)), 303);

  const user = await requireUser(here);
  const db = await getDb();
  if (!(await memberRoom(db, user.id, roomId))) return back("member");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_REQUEST_BYTES) return back("size");

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return back("choose");
  const checked = checkFile({ name: file.name, contentType: file.type, size: file.size });
  if (!checked.ok) return back(checked.code);

  const safeName = checked.value.name.replace(/[^A-Za-z0-9._-]+/g, "_");
  const storageKey = `rooms/${roomId}/${randomUUID()}-${safeName}`;
  const storage = getStorage();
  await storage.put(storageKey, new Uint8Array(await file.arrayBuffer()), checked.value.contentType);

  const result = await addFile(db, user.id, roomId, { ...checked.value, storageKey });
  if (!result.ok) {
    await storage.remove(storageKey).catch((error) => console.error("Could not delete stored bytes", storageKey, error));
    return back("member");
  }
  return back();
}
