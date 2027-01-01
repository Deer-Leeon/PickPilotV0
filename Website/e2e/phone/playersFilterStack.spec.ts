import type { Page } from "@playwright/test";
import { openCase } from "./audit";
import { expect, test } from "./phoneTest";

/** Tatum on 8 Dec at Atlanta, with three saved seasons behind him. */
const PLAYER = "/nba/studio/players?player=jayson-tatum&date=2026-12-08&game=bos-atl";

const drawerOf = (page: Page) => page.locator("[data-filter-body]").filter({ visible: true }).first();
const sampleOf = (page: Page) => page.locator("[data-window-sample]").filter({ visible: true }).first();

test("Away and DefRtg #21–#30 stack across three seasons, and a play type narrows them", async ({ page }) => {
  expect(await openCase(page, { name: "Players filters stack", path: `${PLAYER}&filters=s:2024,2025,2026,n:20,away,defRtg:21~30`, open: "Filters" })).toEqual([]);
  const drawer = drawerOf(page);
  const active = drawer.getByLabel("Active filters");
  await expect(active).toContainText("Away");
  await expect(active).toContainText("DefRtg #21–#30");
  const cells = sampleOf(page).locator("[data-log-cell]").filter({ visible: true });
  await expect(cells.first()).toBeVisible();
  expect(await sampleOf(page).locator('[data-log-cell][data-home="1"]').count()).toBe(0);

  await drawer.locator('input[data-filter-tab="ranks"]').click();
  const plays = drawer.locator('[data-rank-section="play"]');
  await expect(plays).toContainText("Season rank");
  await expect(plays.locator("input[data-chip]")).toHaveCount(8);
  await plays.locator('label:has(input[data-chip="transition"])').click();
  await expect(page).toHaveURL(/transition/);
  await expect(drawer.locator('input[data-range-lo="transition"]')).toHaveValue("1");
  await drawer.locator('input[data-range-hi="transition"]').fill("10");
  await expect(active).toContainText("Transition #1–#10");
  await expect(active).toContainText("DefRtg #21–#30");
  await expect(page).toHaveURL(/transition:1~10/);
});

test("a phrase only offers while typing, applies on Enter or a tap, and says what it replaces", async ({ page }) => {
  expect(await openCase(page, { name: "Players filter phrase", path: PLAYER, open: "Filters" })).toEqual([]);
  const drawer = drawerOf(page);
  const search = drawer.getByLabel("Search filters");
  const row = drawer.locator("[data-apply-search]");
  const active = drawer.getByLabel("Active filters");

  await search.focus();
  await drawer.getByRole("button", { name: "away vs top 10 defense" }).click();
  await expect(search).toHaveValue("away vs top 10 defense");
  await expect(row).toContainText("Away + DefRtg #1–#10");

  await search.fill("home 20+ min all seasons");
  await expect(row).toContainText("Home + Minutes 20+ + 24/25 + 25/26 + 26/27");
  await expect(row).toContainText("matching games");
  await expect(page).not.toHaveURL(/home/);
  await search.press("Enter");
  await expect(page).toHaveURL(/home/);
  await expect(page).toHaveURL(/min:20~/);
  await expect(search).toHaveValue("");
  await expect(active).toContainText("Minutes 20+");
  await expect(drawer.locator('input[data-season="2024"]')).toBeChecked();

  await search.fill("away banana");
  await expect(drawer.getByText("Away replaces Home")).toBeVisible();
  await expect(drawer.locator("[data-search-unknown]")).toHaveText("Not understood: banana");
  await row.click();
  await expect(active).toContainText("Away");
  await expect(active).not.toContainText("Home");
  await expect(active).toContainText("Minutes 20+");
});
