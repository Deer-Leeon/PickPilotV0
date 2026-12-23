import { test as base, expect, type Page } from "@playwright/test";

const REMOTE_IMAGE = /https:\/\/(cdn\.nba\.com|a\.espncdn\.com)\//;

/** Phone tests share one page setup: remote logos and headshots never hold a load. */
export const test = base.extend({
  page: async ({ page }, provide) => {
    await page.route(REMOTE_IMAGE, (route) => route.abort());
    await provide(page);
  },
});

export { expect, type Page };
