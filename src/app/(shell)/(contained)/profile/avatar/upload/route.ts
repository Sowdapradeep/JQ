import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { PROFILE_AVATAR_LIMITS } from "@/core/profile-rules";
import { setUserAvatar } from "@/core/profiles";
import { getSignedInUser } from "@/server/auth";
import { safeNextPath, siteOrigin } from "@/server/auth-config";
import { getDb } from "@/server/db";
import { getStorage } from "@/server/storage";

/** Uploads a member's profile photo (used from /welcome onboarding or /profile/edit). */
export async function POST(request: NextRequest) {
  const user = await getSignedInUser();
  const wantsJson = request.headers.get("x-upload-json") === "1";

  if (!user) {
    if (wantsJson) return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
    return NextResponse.redirect(new URL("/sign-in?next=%2Fwelcome", siteOrigin(request.nextUrl.origin)), 303);
  }

  const form = await request.formData().catch(() => null);
  const returnTo = safeNextPath(typeof form?.get("next") === "string" ? String(form.get("next")) : "/profile/edit");
  const fail = (error: string, code: string) =>
    wantsJson
      ? NextResponse.json({ ok: false, error }, { status: 400 })
      : NextResponse.redirect(new URL(`${returnTo}${returnTo.includes("?") ? "&" : "?"}avatarError=${code}`, siteOrigin(request.nextUrl.origin)), 303);

  if (Number(request.headers.get("content-length") ?? 0) > PROFILE_AVATAR_LIMITS.maxBytes + 64 * 1024) {
    return fail("The picture can be at most 2 MB.", "size");
  }

  const file = form?.get("file");
  if (!(file instanceof File)) return fail("Choose a PNG, JPEG, WebP or GIF image.", "type");

  const ext = file.type.split("/")[1] ?? "img";
  const storageKey = `users/${user.id}/avatar-${randomUUID()}.${ext}`;
  const storage = getStorage();
  await storage.put(storageKey, new Uint8Array(await file.arrayBuffer()), file.type);

  const result = await setUserAvatar(await getDb(), user.id, { contentType: file.type, size: file.size, storageKey });
  if (!result.ok) {
    await storage.remove(storageKey).catch(() => undefined);
    if (result.reason === "size") return fail("The picture can be at most 2 MB.", "size");
    return fail("Use a PNG, JPEG, WebP or GIF image.", "type");
  }

  if (result.previousKey) {
    await storage.remove(result.previousKey).catch((e) => console.error("Could not delete old user avatar", e));
  }

  if (wantsJson) return NextResponse.json({ ok: true, avatarUrl: result.avatarUrl });
  return NextResponse.redirect(new URL(returnTo, siteOrigin(request.nextUrl.origin)), 303);
}
