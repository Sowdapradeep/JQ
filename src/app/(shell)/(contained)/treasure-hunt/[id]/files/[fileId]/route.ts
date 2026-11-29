import { getHuntFile } from "@/core/treasure-hunt";
import { getDb } from "@/server/db";
import { getStorage } from "@/server/storage";

/** Precious Problems are public, so their files are too; bytes stream through our server. */
export async function GET(_request: Request, { params }: RouteContext<"/treasure-hunt/[id]/files/[fileId]">) {
  const { id, fileId } = await params;
  const file = await getHuntFile(await getDb(), id, fileId);
  if (!file) return new Response("Not found", { status: 404 });
  const bytes = await getStorage().get(file.storageKey);
  if (!bytes) return new Response("Not found", { status: 404 });
  const disposition = file.contentType.startsWith("image/") ? "inline" : "attachment";
  const body = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const ascii = file.name.replace(/[^\x20-\x7e]|["\\]/g, "_");
  return new Response(body, {
    headers: {
      "Content-Type": file.contentType,
      "Content-Length": String(bytes.byteLength),
      "Content-Disposition": `${disposition}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
