import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  expect: { timeout: 15000 },
  timeout: 60000,
  use: { locale: "en-US", reducedMotion: "reduce" },
  projects: ["Asia/Amman", "Europe/Rome"].map((timezoneId) => ({
    name: timezoneId,
    use: { timezoneId },
  })),
  workers: 1,
});
