import { defineConfig } from "@playwright/test";

// NCB-P1 QA config. Servers are started by the tester (see docs/work/2026-12-nav-categories-bundles/QA_REPORT-P1.md).
export default defineConfig({
  testDir: "./tests/e2e/p1",
  timeout: 150_000,
  workers: 1,
  fullyParallel: false,
  reporter: [["list"], ["json", { outputFile: process.env.QA_JSON ?? "qa-p1-results.json" }]],
  use: { channel: "msedge", baseURL: process.env.WEB_URL ?? "http://127.0.0.1:3101", trace: "off", screenshot: "only-on-failure" },
});
