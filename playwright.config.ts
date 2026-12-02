import { defineConfig } from "@playwright/test";

/**
 * Browser tests, run in both languages (proposal: "Playwright tests in both languages").
 * Uses the locally installed Google Chrome, so no browser download is needed.
 *   npm run test:e2e
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  // Tests share the in-memory mock DB of the dev server, so run them one at a time.
  workers: 1,
  fullyParallel: false,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  projects: [
    { name: "ar", use: { appLocale: "ar" } as object },
    { name: "en", use: { appLocale: "en" } as object },
  ],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
