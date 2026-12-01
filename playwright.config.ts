import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

/**
 * Browser tests run the real app against a throwaway local PGlite database,
 * with the test-only sign-in switched on. No Supabase or internet needed.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    // Wipe the test database and uploads before the server starts, so every run begins empty.
    command: `node -e "for (const d of ['.data/e2e-pglite','.data/e2e-uploads']) require('fs').rmSync(d,{recursive:true,force:true})" && npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 180_000,
    reuseExistingServer: false,
    env: {
      E2E_TEST_AUTH: "1",
      DB_DRIVER: "pglite",
      PGLITE_DIR: ".data/e2e-pglite",
      UPLOADS_DIR: ".data/e2e-uploads",
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
      // Redirects (sign-in, uploads) must come back to this test server, whatever .env.local says.
      NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}`,
    },
  },
});
