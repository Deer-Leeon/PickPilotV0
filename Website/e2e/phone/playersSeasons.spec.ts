import { openCase } from "./audit";
import { expect, test } from "./phoneTest";

/** Tatum on 8 Dec, with 24/25 and 26/27 both on. */
const PLAYER = "/nba/studio/players?player=jayson-tatum&date=2026-12-08&game=bos-atl&filters=s:2024,2026";

test("24/25 and 26/27 together fill Tatum's chart", async ({ page }) => {
  expect(await openCase(page, { name: "Players seasons", path: PLAYER })).toEqual([]);
  const sample = page.locator("[data-window-sample]").filter({ visible: true }).first();
  await expect(sample.locator("[data-mark], [data-log-cell]").filter({ visible: true }).first()).toBeVisible({ timeout: 15_000 });
  expect(await sample.locator("[data-log-cell][data-miss='0']").count()).toBeGreaterThan(0);
});
