import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    testTimeout: 20000,
    // Each test builds a fresh PostgreSQL (PGlite) and applies every migration; give that room.
    hookTimeout: 60000,
  },
});
