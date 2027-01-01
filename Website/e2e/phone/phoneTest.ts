import { test as base, expect, type BrowserContext, type Page, type TestInfo, type WorkerInfo } from "@playwright/test";

const REMOTE_IMAGE = /https:\/\/(cdn\.nba\.com|a\.espncdn\.com)\//;

/** Options Playwright's project puts on `use` that a browser context does not take. */
const TEST_ONLY = new Set([
  "launchOptions",
  "trace",
  "screenshot",
  "video",
  "actionTimeout",
  "navigationTimeout",
  "contextOptions",
  "headless",
  "channel",
  "connectOptions",
]);

function contextOptions(info: TestInfo | WorkerInfo) {
  const options: Record<string, unknown> = { ...info.project.use.contextOptions };
  for (const [key, value] of Object.entries(info.project.use)) {
    if (!TEST_ONLY.has(key)) options[key] = value;
  }
  return options;
}

interface PhoneWorker {
  context: BrowserContext;
  page: Page;
  ran: number;
}

/** WebKit slows down if one page is kept for the whole run, so the page is replaced after this many cases. */
const RECYCLE_EVERY = 15;

async function holdRemoteImages(page: Page) {
  await page.route(REMOTE_IMAGE, (route) => route.abort());
}

async function resetPage(context: BrowserContext, page: Page, testInfo: TestInfo) {
  await page.unrouteAll({ behavior: "ignoreErrors" });
  await holdRemoteImages(page);
  await context.clearCookies();
  await page.emulateMedia({ reducedMotion: null });
  const viewport = testInfo.project.use.viewport;
  if (viewport) await page.setViewportSize(viewport);
  if (page.url().startsWith("http://localhost:3220") || page.url().startsWith("http://127.0.0.1:3220")) {
    try {
      await page.evaluate(() => {
        const active = document.activeElement;
        if (active instanceof HTMLElement) active.blur();
        localStorage.clear();
        sessionStorage.clear();
      });
    } catch {
      // The previous document may already be leaving.
    }
  }
  await page.goto("about:blank");
}

/**
 * Phone tests share one page setup: remote logos and headshots never hold a
 * load. Each worker keeps one browser, and keeps one page for several cases, so
 * a case does not pay to open WebKit again. The page is replaced every 15
 * cases, because WebKit slows down on a page that stays open for the whole
 * run. Storage, cookies, routes, reduced motion and the viewport are put back,
 * and the page is taken to a blank document, before the next case.
 *
 * The reset is an automatic fixture, not `beforeEach`: a hook in this file
 * runs only for the first spec file a worker loads.
 */
export const test = base.extend<{ phoneReset: void }, { phoneWorker: PhoneWorker }>({
  phoneWorker: [
    async ({ browser }, provide, workerInfo) => {
      const context = await browser.newContext(contextOptions(workerInfo));
      const page = await context.newPage();
      await holdRemoteImages(page);
      await provide({ context, page, ran: 0 });
      await context.close();
    },
    { scope: "worker" },
  ],
  context: async ({ phoneWorker }, provide) => {
    await provide(phoneWorker.context);
  },
  page: async ({ phoneWorker }, provide) => {
    phoneWorker.ran += 1;
    if (phoneWorker.ran > RECYCLE_EVERY) {
      await phoneWorker.page.close();
      phoneWorker.page = await phoneWorker.context.newPage();
      await holdRemoteImages(phoneWorker.page);
      phoneWorker.ran = 1;
    }
    await provide(phoneWorker.page);
  },
  phoneReset: [
    async ({ context, page }, provide, testInfo) => {
      await resetPage(context, page, testInfo);
      await provide();
    },
    { auto: true },
  ],
});

/** The page slot sets this once its tree has hydrated, so a click or a fill is not lost on the server HTML. */
export async function waitForHydrated(page: Page) {
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "");
}

export { expect, type Page };
