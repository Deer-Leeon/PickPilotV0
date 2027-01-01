import { openCase } from "./audit";
import { expect, test } from "./phoneTest";

/** Tatum on 8 Dec. An old All link opens Filters on 20, with 10 and 20 and no All. */
const PLAYER = "/nba/studio/players?player=jayson-tatum&date=2026-12-08&game=bos-atl&filters=n:all";

test("an old n:all link opens Filters on 20, with 10 and 20 and no All", async ({ page }) => {
  expect(await openCase(page, { name: "Players filters old all", path: PLAYER, open: "Filters" })).toEqual([]);
  const games = page.locator("fieldset").filter({ hasText: "Games" }).filter({ visible: true }).first();
  await expect(games.locator('input[data-count="10"]')).toHaveCount(1);
  await expect(games.locator('input[data-count="20"]')).toBeChecked();
  await expect(games.locator('input[data-count="all"]')).toHaveCount(0);
  await expect(games.getByText("All", { exact: true })).toHaveCount(0);
});

test("Opp Rankings opens, a ranking range is set, and the chart follows", async ({ page }) => {
  expect(await openCase(page, { name: "Players filters opp rankings", path: "/nba/studio/players?player=jayson-tatum&date=2026-12-08&game=bos-atl", open: "Filters" })).toEqual([]);
  const drawer = page.locator("[data-filter-body]").filter({ visible: true }).first();
  await drawer.locator('input[data-filter-tab="ranks"]').click();
  const ranks = drawer.locator('[data-filter-panel="ranks"]');
  await expect(ranks).toBeVisible();
  await ranks.locator('label:has(input[data-chip="dvp"])').click();
  const from = drawer.locator('input[data-range-lo="dvp"]');
  const to = drawer.locator('input[data-range-hi="dvp"]');
  await expect(from).toBeVisible();
  await expect(from).toHaveValue("1");
  await expect(to).toHaveValue("30");
  await from.fill("1");
  await to.fill("10");
  await expect(drawer.getByLabel("Active filters")).toContainText("Def vs Position");
  await expect(page.locator("[data-window-sample]").filter({ visible: true }).first()).toBeVisible();
});

test("Challenging sets Position to #1–10", async ({ page }) => {
  expect(await openCase(page, { name: "Players filters challenging", path: "/nba/studio/players?player=jayson-tatum&date=2026-12-08&game=bos-atl", open: "Filters" })).toEqual([]);
  const drawer = page.locator("[data-filter-body]").filter({ visible: true }).first();
  await drawer.locator('input[data-filter-tab="ranks"]').click();
  await drawer.locator('[data-filter-panel="ranks"] label:has(input[data-chip="dvp"])').click();
  await drawer.locator('button[data-rank-preset="challenging"]').click();
  await expect(drawer.locator('input[data-range-lo="dvp"]')).toHaveValue("1");
  await expect(drawer.locator('input[data-range-hi="dvp"]')).toHaveValue("10");
  await expect(drawer.getByLabel("Active filters")).toContainText("#1–#10");
  await expect(page.locator("[data-window-sample]").filter({ visible: true }).first()).toBeVisible();
});

test("L10 writes rw:l10 and the ranking chips follow", async ({ page }) => {
  expect(await openCase(page, { name: "Players filters L10 ranks", path: "/nba/studio/players?player=jayson-tatum&date=2026-12-08&game=bos-atl", open: "Filters" })).toEqual([]);
  const drawer = page.locator("[data-filter-body]").filter({ visible: true }).first();
  await drawer.locator('input[data-filter-tab="ranks"]').click();
  await drawer.locator('input[data-rank-window="l10"]').click();
  await expect(page).toHaveURL(/rw:l10/);
  await drawer.locator('[data-filter-panel="ranks"] label:has(input[data-chip="dvp"])').click();
  await expect(drawer.locator('input[data-range-lo="dvp"]')).toHaveValue("1");
  await expect(drawer.locator('input[data-range-hi="dvp"]')).toHaveValue("30");
  await expect(page.locator("[data-window-sample]").filter({ visible: true }).first()).toBeVisible();
});
