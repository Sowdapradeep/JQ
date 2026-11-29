import { getFile } from "@/core/files";
import { getSignedInUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { getStorage } from "@/server/storage";

/** Download. The membership check happens here, on our server, so storage itself never needs to be public. */
export async function GET(_request: Request, { params }: RouteContext<"/clans/[slug]/rooms/[roomId]/files/[fileId]">) {
  const { roomId, fileId } = await params;
  const user = await getSignedInUser();
  if (!user) return new Response("Sign in to download this file.", { status: 401 });

  const file = await getFile(await getDb(), user.id, fileId);
  if (!file || file.roomId !== roomId) return new Response("Not found", { status: 404 });
  const bytes = await getStorage().get(file.storageKey);
  if (!bytes) return new Response("Not found", { status: 404 });

  const disposition = file.contentType.startsWith("image/") ? "inline" : "attachment";
  const body = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  return new Response(body, {
    headers: {
      "Content-Type": file.contentType,
      "Content-Length": String(bytes.byteLength),
      // RFC 5987 so names in any script survive; the plain ascii fallback comes first.
      "Content-Disposition": `${disposition}; filename="${file.name.replace(/[^\x20-\x7e]|["\\]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
