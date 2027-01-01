import { expect, test, waitForHydrated, type Page } from "./phoneTest";

/**
 * Rule 12: a Players tap shows the named person at once. A performer on
 * another night may still wait for that night; the previous player does not stay.
 */
const PLAYER = "/nba/studio/players?player=jayson-tatum&date=2026-12-08&game=bos-atl";
const tabBar = (page: Page) => page.locator("[data-tab-bar]");
const heading = (page: Page) => page.locator("[data-page-scroller] h2").filter({ visible: true }).first();

async function open(page: Page, path: string) {
  await page.goto(path, { waitUntil: "domcontentloaded" });
  await expect(tabBar(page)).toBeVisible();
  await expect(page.locator('[role="status"][aria-label^="Loading"]')).toHaveCount(0);
  await waitForHydrated(page);
}

async function openPerformers(page: Page) {
  await page.locator('[data-panel-trigger="standOuts"]').filter({ visible: true }).first().click();
  await expect(page.locator('[role="dialog"]')).toBeVisible();
  await page.getByRole("radio", { name: "Top performers" }).click();
  await expect(page.locator('[role="dialog"] h2.font-display', { hasText: "Top performers" })).toBeVisible();
  await expect(page.locator('[role="dialog"] a[aria-label^="Research "]').first()).toBeVisible();
}

function sameNight(href: string, openNight: string | null): boolean {
  return new URL(href, "http://localhost").searchParams.get("date") === openNight;
}

test("a performer on another night is named before that night's chart arrives", async ({ page }) => {
  await open(page, PLAYER);
  const previous = (await heading(page).textContent())?.trim() ?? "";
  expect(previous.length).toBeGreaterThan(0);
  const openNight = new URL(page.url()).searchParams.get("date");

  await page.route(
    (url) => url.searchParams.has("_rsc"),
    async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2500));
      await route.continue();
    },
  );

  await openPerformers(page);
  const links = page.locator('[role="dialog"] a[aria-label^="Research "]');
  const count = await links.count();
  expect(count).toBeGreaterThan(0);
  let target = -1;
  let name = "";
  for (let index = 0; index < count; index++) {
    const href = await links.nth(index).getAttribute("href");
    const label = await links.nth(index).getAttribute("aria-label");
    if (!href || !label) continue;
    if (sameNight(href, openNight)) continue;
    target = index;
    name = label.replace(/^Research /, "");
    break;
  }
  expect(target, "a top performer whose night is not the one on screen").toBeGreaterThanOrEqual(0);

  await links.nth(target).click();
  await expect(page).toHaveURL(new RegExp(`player=`));
  await expect(page.locator('[role="dialog"]')).toHaveCount(0);
  await expect(heading(page)).toHaveText(name, { timeout: 1500 });
  await expect(page.getByRole("heading", { name: previous, exact: true })).toHaveCount(0);
  await expect(page.locator("[data-player-pending]")).toHaveCount(0, { timeout: 15_000 });
  await expect(heading(page)).toHaveText(name);
});

test("a same-night roster click swaps the name at once", async ({ page }) => {
  await open(page, PLAYER);
  const previous = (await heading(page).textContent())?.trim() ?? "";
  await page.getByRole("button", { name: "Change player" }).click();
  const next = page.locator('[role="dialog"] a[aria-label^="Show "]').filter({ hasNotText: previous }).first();
  const label = await next.getAttribute("aria-label");
  expect(label).toBeTruthy();
  const name = label!.replace(/^Show /, "");
  await next.click();
  await expect(heading(page)).toHaveText(name, { timeout: 1000 });
});
