import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3498";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  use: { baseURL, launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } },
  webServer: {
    command: "node apps/web/node_modules/next/dist/bin/next start apps/web -H 127.0.0.1 -p 3498",
    url: baseURL,
    timeout: 30000,
  },
});
