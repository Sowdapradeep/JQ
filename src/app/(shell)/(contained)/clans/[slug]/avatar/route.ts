import { clanAvatarFile } from "@/core/clans";
import { getDb } from "@/server/db";
import { getStorage } from "@/server/storage";

/** A Clan's uploaded picture. Public, like the Clan page; cached by the version in the URL. */
export async function GET(_request: Request, { params }: RouteContext<"/clans/[slug]/avatar">) {
  const { slug } = await params;
  const key = await clanAvatarFile(await getDb(), slug);
  const bytes = key ? await getStorage().get(key) : null;
  if (!key || !bytes) return new Response("Not found", { status: 404 });
  const type = key.endsWith(".png") ? "image/png" : key.endsWith(".webp") ? "image/webp" : key.endsWith(".gif") ? "image/gif" : "image/jpeg";
  const body = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  return new Response(body, { headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" } });
}
