import { expect, test, waitForHydrated, type Page } from "./phoneTest";

const tabBar = (page: Page) => page.locator("[data-tab-bar]");

async function open(page: Page, path: string) {
  await page.goto(path, { waitUntil: "domcontentloaded" });
  await expect(tabBar(page)).toBeVisible();
  await expect(page.locator('[role="status"][aria-label^="Loading"]')).toHaveCount(0);
  await waitForHydrated(page);
}

test("college search finds a club and a player from the saved boxes", async ({ page }) => {
  await open(page, "/cbb/studio");
  await page.locator('header button[aria-label="Search"]').click();
  const field = page.getByRole("combobox", { name: "Search players and teams" });
  await expect(field).toBeVisible();
  await field.fill("Michigan State");
  await expect(page.getByRole("option", { name: /Michigan State Spartans/ })).toBeVisible();
  await field.fill("Fears");
  await expect(page.getByRole("option", { name: /Jeremy Fears Jr\./ })).toBeVisible();
});
