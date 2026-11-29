import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { AVATAR_LIMITS, getClan, setClanAvatar } from "@/core/clans";
import { requireUser } from "@/server/auth";
import { siteOrigin } from "@/server/auth-config";
import { getDb } from "@/server/db";
import { getStorage } from "@/server/storage";

/** The Owner uploads the Clan's picture (plain multipart form). Old bytes are deleted on success. */
export async function POST(request: NextRequest, { params }: RouteContext<"/clans/[slug]/avatar/upload">) {
  const { slug } = await params;
  const page = `/clans/${slug}`;
  const back = (code?: string) => NextResponse.redirect(new URL(`${page}${code ? `?avatarError=${code}` : ""}`, siteOrigin(request.nextUrl.origin)), 303);
  const user = await requireUser(page);
  if (Number(request.headers.get("content-length") ?? 0) > AVATAR_LIMITS.maxBytes + 64 * 1024) return back("size");
  const db = await getDb();
  const clan = await getClan(db, slug, user.id);
  if (!clan) return back("not_owner");
  const file = (await request.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return back("type");

  const ext = file.type.split("/")[1] ?? "img";
  const storageKey = `clans/${clan.id}/avatar-${randomUUID()}.${ext}`;
  const storage = getStorage();
  await storage.put(storageKey, new Uint8Array(await file.arrayBuffer()), file.type);
  const result = await setClanAvatar(db, user.id, clan.id, { contentType: file.type, size: file.size, storageKey });
  if (!result.ok) {
    await storage.remove(storageKey).catch(() => undefined);
    return back(result.reason);
  }
  if (result.previousKey) await storage.remove(result.previousKey).catch((e) => console.error("Could not delete old avatar", e));
  return back();
}
