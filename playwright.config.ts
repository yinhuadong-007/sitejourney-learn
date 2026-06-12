import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  use: {
    baseURL: "http://127.0.0.1:3025",
    trace: "on-first-retry",
  },
  webServer: {
    command: "powershell -NoProfile -ExecutionPolicy Bypass -Command \"Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue; npm run build; npm run start -- --hostname 127.0.0.1 --port 3025\"",
    env: { DATABASE_URL: "file:./dev.db", DEEPSEEK_API_KEY: "" },
    url: "http://127.0.0.1:3025",
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
