import type { MetadataRoute } from "next";
import { siteUrl } from "@/features/shell/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // Private or per-person pages have nothing for search engines.
    rules: { userAgent: "*", allow: "/", disallow: ["/auth/", "/welcome", "/profile", "/settings", "/problems/new", "/clans/new"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
