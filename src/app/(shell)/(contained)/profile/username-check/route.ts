import { NextResponse, type NextRequest } from "next/server";
import { USERNAME_REGEX, normaliseUsername } from "@/core/profile-rules";
import { isUsernameAvailable } from "@/core/profiles";
import { getSignedInUser } from "@/server/auth";
import { getDb } from "@/server/db";

export async function GET(request: NextRequest) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ available: false, error: "Sign in required." }, { status: 401 });

  const clean = normaliseUsername(request.nextUrl.searchParams.get("username"));
  if (!clean) return NextResponse.json({ available: false, username: clean, error: "Enter a username." });
  if (!USERNAME_REGEX.test(clean)) {
    return NextResponse.json({
      available: false,
      username: clean,
      error: "Use 3–24 lowercase letters, numbers, or underscores.",
    });
  }

  const available = await isUsernameAvailable(await getDb(), clean, user.id);
  return NextResponse.json({
    available,
    username: clean,
    error: available ? undefined : `@${clean} is already taken.`,
  });
}
