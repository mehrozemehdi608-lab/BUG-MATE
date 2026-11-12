import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  use: {
    baseURL: "http://localhost:3100",
    browserName: "chromium",
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  },
  workers: 1,
  reporter: "list",
  webServer: {
    command: "npm start -- --port 3100",
    url: "http://localhost:3100",
    reuseExistingServer: false,
    timeout: 60000,
    env: {
      BUG_MATE_ACCESS_TOKEN:
        process.env.BUG_MATE_TEST_TOKEN ?? "test-only-workspace-token",
      OPENAI_API_KEY: "",
      NODE_ENV: "production",
    },
  },
});
