import { openCase } from "./audit";
import { expect, test, type Page } from "./phoneTest";

/** The stats beyond the first eight: the grouped menu, a custom line, the yes or no chart and the slip. */
const PLAYER = "/nba/studio/players?player=jayson-tatum&date=2026-12-08";
const more = (page: Page) => page.locator("[data-stat-tabs] > button");
const choice = (page: Page, value: string) => page.locator(`[data-choice="${value}"]`).filter({ visible: true });

test("the More menu opens a stat without a line on a custom one", async ({ page }) => {
  expect(await openCase(page, { name: "Players", path: PLAYER })).toEqual([]);
  // All four tabs fit beside More.
  expect(await page.getByRole("tablist", { name: "Market" }).evaluate((row) => row.scrollWidth - row.clientWidth)).toBeLessThanOrEqual(1);
  await more(page).click();
  await expect(page.locator('[data-choice-group="defense"]').filter({ visible: true })).toHaveText("Defense");
  await expect(choice(page, "PF")).toContainText("No line");
  await choice(page, "PF").click();
  await expect(page).toHaveURL(/stat=PF/);
  await expect(more(page)).toContainText("PF");

  const control = page.locator("[data-custom-line]");
  await expect(control).toContainText("Custom line");
  await expect(control.locator("button[aria-pressed]")).toHaveCount(0);
  const start = Number(await control.locator("output").textContent());
  await control.getByRole("button", { name: "Raise the line" }).click();
  await expect(page).toHaveURL(new RegExp(`line=${start + 1}`));
  await expect(control.locator("output")).toHaveText(String(start + 1));
  await control.getByRole("button", { name: /Reset/ }).click();
  await expect(page).not.toHaveURL(/line=/);

  await page.getByRole("tab", { name: "Game log" }).click();
  await expect(page.getByRole("columnheader", { name: "PF" })).toBeVisible();
  await page.getByRole("tablist", { name: "Market" }).getByRole("tab", { name: "Points" }).click();
  await expect(control).toHaveCount(0);
});

test("a double-double charts hits and misses and goes on the slip", async ({ page }) => {
  expect(await openCase(page, { name: "Players", path: `${PLAYER}&stat=DD` })).toEqual([]);
  const sample = page.locator('[data-window-sample="l10"]');
  await expect(sample.locator("[data-yes-no-rate]")).toHaveText(/^In \d+ of \d+$/);
  await expect(sample.locator("[data-mark]").first()).toBeVisible();
  const yes = page.locator('button[aria-label^="Jayson Tatum double-double yes"]').filter({ visible: true });
  await yes.click();
  await page.locator('[data-panel-trigger="slip"]').filter({ visible: true }).first().click();
  await expect(page.getByRole("button", { name: "Remove Jayson Tatum Double-double" })).toBeVisible();
});
