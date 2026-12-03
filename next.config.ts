import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite ships WebAssembly; load it from node_modules instead of bundling (used only in browser tests).
  serverExternalPackages: ["@electric-sql/pglite", "@electric-sql/pglite-pgvector"],
  cacheComponents: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // Basic protection on every response. A full Content-Security-Policy needs nonces for the inline
  // theme/intro scripts; planned separately.
  async headers() {
    return [
      {
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      {
        source: "/avatars/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" }, // no clickjacking: the site can't be framed
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          ...(process.env.NODE_ENV === "production"
            ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
            : []),
        ],
      },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
