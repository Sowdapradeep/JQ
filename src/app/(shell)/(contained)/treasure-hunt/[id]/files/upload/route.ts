import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { FILE_LIMITS } from "@/core/file-rules";
import { checkFile } from "@/core/files";
import { addHuntFile } from "@/core/treasure-hunt";
import { requireUser } from "@/server/auth";
import { siteOrigin } from "@/server/auth-config";
import { getDb } from "@/server/db";
import { getStorage } from "@/server/storage";

const MAX_REQUEST_BYTES = FILE_LIMITS.maxBytes + 64 * 1024;

/** The poster attaches a brief, spec or photo to their Precious Problem (plain multipart form). */
export async function POST(request: NextRequest, { params }: RouteContext<"/treasure-hunt/[id]/files/upload">) {
  const { id } = await params;
  const page = `/treasure-hunt/${id}`;
  const back = (code?: string) => NextResponse.redirect(new URL(`${page}${code ? `?fileError=${code}` : ""}`, siteOrigin(request.nextUrl.origin)), 303);
  const user = await requireUser(page);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_REQUEST_BYTES) return back("size");
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return back("choose");
  const checked = checkFile({ name: file.name, contentType: file.type, size: file.size });
  if (!checked.ok) return back(checked.code);
  const storageKey = `hunts/${id}/${randomUUID()}-${checked.value.name.replace(/[^A-Za-z0-9._-]+/g, "_")}`;
  const storage = getStorage();
  await storage.put(storageKey, new Uint8Array(await file.arrayBuffer()), checked.value.contentType);
  const result = await addHuntFile(await getDb(), user.id, id, { ...checked.value, storageKey });
  if (!result.ok) {
    await storage.remove(storageKey).catch((error) => console.error("Could not delete stored bytes", storageKey, error));
    return back(result.reason === "limit" ? "limit" : "author");
  }
  return back();
}
