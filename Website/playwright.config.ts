import { defineConfig, devices } from "@playwright/test";

const PORT = 3220;

/**
 * The phone tests (`e2e/phone/`, rules in `docs/PHONE.md`). They run on a
 * production build, as the page check does: the dev server is several times
 * slower and shows loading states a real visit never sees. A server already
 * listening on the port is reused, so `npx next start -p 3220` in another
 * terminal skips the build. `npm run verify` sets `PHONE_FRESH_BUILD` and
 * always builds its own, so the check that decides a change is done never
 * tests an older build; a server left on the port stops it instead.
 */
export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/phone/recording.ts",
  fullyParallel: true,
  timeout: 60_000,
  // A retry covers a browser that stalls before the page hydrates. A problem the check finds is the same on every run.
  retries: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}/nba/studio`,
    reuseExistingServer: !process.env.PHONE_FRESH_BUILD,
    timeout: 300_000,
  },
  projects: [
    { name: "phone-360", use: { ...devices["Galaxy S8"] } },
    { name: "phone-390", use: { ...devices["iPhone 13"] } },
    { name: "phone-430", use: { ...devices["iPhone 14 Pro Max"] } },
  ],
});
