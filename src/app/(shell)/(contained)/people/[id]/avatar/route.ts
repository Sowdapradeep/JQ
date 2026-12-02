import { userAvatarFile } from "@/core/profiles";
import { isUuid } from "@/core/ids";
import { getDb } from "@/server/db";
import { getStorage } from "@/server/storage";

/** A member's uploaded profile photo. Public, like their profile page; cached by the version query param. */
export async function GET(_request: Request, { params }: RouteContext<"/people/[id]/avatar">) {
  const { id } = await params;
  if (!isUuid(id)) return new Response("Not found", { status: 404 });
  const key = await userAvatarFile(await getDb(), id);
  const bytes = key ? await getStorage().get(key) : null;
  if (!key || !bytes) return new Response("Not found", { status: 404 });
  const type = key.endsWith(".png") ? "image/png" : key.endsWith(".webp") ? "image/webp" : key.endsWith(".gif") ? "image/gif" : "image/jpeg";
  const body = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  return new Response(body, { headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" } });
}
