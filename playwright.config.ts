import { defineConfig, devices } from "@playwright/test";
import { randomBytes } from "node:crypto";

import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");
if (!process.env.TEST_DATABASE_URL || process.env.TEST_DATABASE_URL === process.env.DATABASE_URL || !new URL(process.env.TEST_DATABASE_URL).pathname.endsWith("_test")) throw new Error("Cần TEST_DATABASE_URL riêng, tên DB kết thúc bằng _test.");

import { testAccounts, m8TestAccounts } from "./tests/fixtures/auth";
const authAccounts = [...testAccounts, ...m8TestAccounts];
const tripCodeTestSecret = randomBytes(32).toString("hex");
process.env.TRIP_JOIN_CODE_SECRET = tripCodeTestSecret;

export default defineConfig({
  testDir: "./tests",
  globalSetup: "./tests/setup.ts",
  testMatch: process.env.TEST_DATABASE_FAILURE === "1" ? "**/organizations-db-error.spec.ts" : "**/*.spec.ts",
  testIgnore: process.env.TEST_DATABASE_FAILURE === "1" ? [] : ["**/organizations-db-error.spec.ts"],
  use: { baseURL: "http://127.0.0.1:3100", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"], defaultBrowserType: "chromium" } },
  ],
  webServer: {
    env: { AUTH_ACCOUNTS: JSON.stringify(authAccounts), PLAYWRIGHT_TEST: "1", AI_MONTHLY_BUDGET_USD: "5", TRIP_JOIN_CODE_SECRET: tripCodeTestSecret, DATABASE_URL: process.env.TEST_DATABASE_FAILURE === "1" ? "postgresql://invalid:invalid@127.0.0.1:1/heritage_test" : process.env.TEST_DATABASE_URL },
    command: process.env.M2_TEST_PRODUCTION === "1"
      ? "npm start -- --hostname 127.0.0.1 --port 3100"
      : "npm run dev -- --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: false,
    timeout: 120000,
  },
});
