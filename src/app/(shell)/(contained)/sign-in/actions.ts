"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/server/auth";
import { safeNextPath, siteOrigin, supabaseConfigured } from "@/server/auth-config";

export async function signInWith(provider: "google" | "github", next: string) {
  if (!supabaseConfigured()) redirect("/sign-in?error=not_configured");

  const origin = siteOrigin((await headers()).get("origin") || "http://localhost:3000");
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNextPath(next))}` },
  });
  if (error || !data.url) redirect("/sign-in?error=sign_in_failed");
  redirect(data.url);
}
