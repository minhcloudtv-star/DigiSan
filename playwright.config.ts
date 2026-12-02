import { defineConfig, devices } from "@playwright/test";

import { testAccounts } from "./tests/fixtures/auth";

export default defineConfig({
  testDir: "./tests",
  use: { baseURL: "http://127.0.0.1:3100", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"], defaultBrowserType: "chromium" } },
  ],
  webServer: {
    env: { AUTH_ACCOUNTS: JSON.stringify(testAccounts) },
    command: process.env.M2_TEST_PRODUCTION === "1"
      ? "npm start -- --hostname 127.0.0.1 --port 3100"
      : "npm run dev -- --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: false,
    timeout: 120000,
  },
});
