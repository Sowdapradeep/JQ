import { NextResponse, type NextRequest } from "next/server";
import { openNotification } from "@/core/notifications";
import { getSignedInUser } from "@/server/auth";
import { signInUrl } from "@/server/auth-config";
import { getDb } from "@/server/db";

/** Opening a notification from the list marks it read, then goes where it points (Day 6, U15). */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSignedInUser();
  const here = `/notifications/open/${id}`;
  if (!user) return NextResponse.redirect(new URL(signInUrl(here), request.url));
  const href = await openNotification(await getDb(), user.id, id);
  // Only paths inside the app, never another site.
  const to = href && href.startsWith("/") && !href.startsWith("//") ? href : "/notifications";
  return NextResponse.redirect(new URL(to, request.url));
}
