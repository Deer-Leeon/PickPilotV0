import { defineConfig, devices } from "@playwright/test";

const PORT = 3220;

/**
 * The phone tests (`e2e/phone/`, rules in `docs/PHONE.md`). They run on a
 * production build, as the page check does: the dev server is several times
 * slower and shows loading states a real visit never sees. A server already
 * listening on the port is reused, so a server started with
 * `PHONE_SAVED_FILES=1 npx next start -p 3220` in another terminal skips
 * the build. `npm run verify` sets `PHONE_FRESH_BUILD` and
 * always builds its own, so the check that decides a change is done never
 * tests an older build; a server left on the port stops it instead.
 *
 * The build and the test server set `PHONE_SAVED_FILES`, so they read the
 * saved JSON even when this machine has Supabase keys. The Playwright run
 * itself is capped at five minutes; the production build sits outside that.
 *
 * The three widths run together, and each width uses two browsers so the
 * suite finishes inside the five-minute cap. A browser that does not connect
 * is given 20 seconds, and a stalled first paint is retried once.
 */
const WIDTHS = [
  { name: "phone-360", use: { ...devices["Galaxy S8"] } },
  { name: "phone-390", use: { ...devices["iPhone 13"] } },
  { name: "phone-430", use: { ...devices["iPhone 14 Pro Max"] } },
];
const WORKERS_PER_WIDTH = 2;

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/phone/recording.ts",
  fullyParallel: true,
  workers: WIDTHS.length * WORKERS_PER_WIDTH,
  timeout: 60_000,
  globalTimeout: 5 * 60_000,
  // A retry covers a browser that stalls before the page hydrates. A problem the check finds is the same on every run.
  retries: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    launchOptions: { timeout: 20_000 },
  },
  webServer: {
    command: "node scripts/phone-server.mjs",
    url: `http://localhost:${PORT}/nba/studio`,
    reuseExistingServer: !process.env.PHONE_FRESH_BUILD,
    timeout: 60_000,
    env: { PHONE_SAVED_FILES: "1" },
    gracefulShutdown: { signal: "SIGTERM", timeout: 5_000 },
  },
  projects: WIDTHS.map((width) => ({ ...width, workers: WORKERS_PER_WIDTH })),
});
