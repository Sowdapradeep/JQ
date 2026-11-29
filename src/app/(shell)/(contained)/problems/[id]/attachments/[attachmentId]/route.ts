import { eq } from "drizzle-orm";
import { schema } from "@/core/db";
import { isUuid } from "@/core/problems";
import { getDb } from "@/server/db";
import { getStorage } from "@/server/storage";

/** Problems are public, so their files are too; the bytes still stream through our server, never straight from storage. */
export async function GET(_request: Request, { params }: RouteContext<"/problems/[id]/attachments/[attachmentId]">) {
  const { id, attachmentId } = await params;
  if (!isUuid(attachmentId)) return new Response("Not found", { status: 404 });
  const db = await getDb();
  const [file] = await db.select().from(schema.problemAttachments).where(eq(schema.problemAttachments.id, attachmentId));
  if (!file || file.problemId !== id || file.kind !== "file" || !file.storageKey || !file.contentType) {
    return new Response("Not found", { status: 404 });
  }
  const bytes = await getStorage().get(file.storageKey);
  if (!bytes) return new Response("Not found", { status: 404 });

  const disposition = file.contentType.startsWith("image/") ? "inline" : "attachment";
  const body = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  return new Response(body, {
    headers: {
      "Content-Type": file.contentType,
      "Content-Length": String(bytes.byteLength),
      "Content-Disposition": `${disposition}; filename="${file.name.replace(/[^\x20-\x7e]|["\\]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
