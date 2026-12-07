import { defineConfig } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT || 34883);
const origin = "http://127.0.0.1:" + port;

export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  use: {
    baseURL: origin,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  },
  webServer: {
    command: "node node_modules/next/dist/bin/next start -H 127.0.0.1 -p " + port,
    url: origin + "/landing",
    timeout: 60000,
  },
});
