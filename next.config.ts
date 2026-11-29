import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite ships WebAssembly; load it from node_modules instead of bundling (used only in browser tests).
  serverExternalPackages: ["@electric-sql/pglite", "@electric-sql/pglite-pgvector"],
  cacheComponents: true,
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
