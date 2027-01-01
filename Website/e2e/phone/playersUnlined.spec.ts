import { openCase } from "./audit";
import { expect, test, type Page } from "./phoneTest";
import { unlinedRosterPlayer } from "./savedMatchups";

/** A rostered player with no posted line, opened from the fold, the board and search. */
const player = unlinedRosterPlayer();
const FOLD = "button[aria-expanded]";
const seen = (page: Page, selector: string) => page.locator(selector).filter({ visible: true });
const columnRow = (page: Page, name: string) => seen(page, `[data-column-player]:has(a[aria-label="Show ${name}"])`);
const boardRow = (page: Page, name: string) => page.locator(`[data-board-rows] li:has(a[aria-label^="Research ${name}"])`).first();
const heading = (page: Page) => seen(page, "[data-page-scroller] h2").first();
const clubFold = (page: Page, club: string) => seen(page, `section[aria-label$="${club}"] ${FOLD}`).filter({ hasText: /without/ });
const searchHit = (page: Page, name: string) => seen(page, "[data-search-hit]").filter({ hasText: name });

async function open(page: Page, path: string, column = false) {
  expect(await openCase(page, { name: "Players unlined", path, ...(column ? { open: "Change player" } : {}) })).toEqual([]);
  if (column) await page.addStyleTag({ content: '[role="dialog"] .overflow-y-auto { scrollbar-width: none; } [role="dialog"] .overflow-y-auto::-webkit-scrollbar { display: none; }' });
}

async function chart(page: Page) {
  await expect(heading(page)).toHaveText(player.name);
  await expect(page.getByRole("tablist", { name: "Market" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Filters" })).toBeVisible();
  await expect(page.locator("[data-custom-line]")).toContainText("Custom line");
  await page.getByRole("tab", { name: "Game log" }).click();
  await expect(page.getByRole("columnheader", { name: "PTS" })).toBeVisible();
  await page.getByRole("tab", { name: "Shot zones" }).click();
  await expect(page.getByRole("tabpanel", { name: "Shot zones" })).toBeVisible();
}

test("a rostered player with no line opens from the column fold", async ({ page }) => {
  await open(page, player.teammate, true);
  await expect(columnRow(page, player.name)).toHaveCount(0);
  await clubFold(page, player.club).tap();
  const row = columnRow(page, player.name);
  await expect(row).toBeVisible();
  await row.locator("a").tap();
  await chart(page);
});

test("a rostered player with no line opens from the board fold", async ({ page }) => {
  await open(page, player.board);
  const fold = seen(page, FOLD).filter({ hasText: /without/ }).first();
  await fold.scrollIntoViewIfNeeded();
  await fold.tap();
  await expect(boardRow(page, player.name)).toBeVisible();
  await boardRow(page, player.name).locator("a").first().tap();
  await chart(page);
});

test("a rostered player with no line opens from search, on a custom line", async ({ page }) => {
  await open(page, `${player.teammate}&q=${encodeURIComponent(player.name)}`, true);
  await searchHit(page, player.name).tap();
  await chart(page);
  await page.locator("[data-stat-tabs] > button").click();
  await page.locator('[data-choice="PF"]').filter({ visible: true }).click();
  await expect(page).toHaveURL(/stat=PF/);
  await expect(page.locator("[data-custom-line]")).toContainText("Custom line");
});
