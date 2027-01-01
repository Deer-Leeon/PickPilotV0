import { openCase } from "./audit";
import { expect, test, waitForHydrated, type Page } from "./phoneTest";

/** The column's search on the board and beside an open player: what it understands, where a pick leads, and the keyboard. */
const BOARD = "/nba/studio/players?date=2026-12-08";
const PLAYER = "/nba/studio/players?player=derrick-white&date=2026-12-08";
const sheet = (page: Page) => page.locator('[role="dialog"]');
const field = (page: Page) => page.getByRole("combobox", { name: "Search players and games" }).filter({ visible: true });
const hits = (page: Page) => page.locator("[data-search-hit]").filter({ visible: true });
const heading = (page: Page) => page.locator("[data-page-scroller] h2").filter({ visible: true }).first();

async function openSearch(page: Page) {
  expect(await openCase(page, { name: "Players search", path: PLAYER, open: "Change player" })).toEqual([]);
  await field(page).focus();
}

test("a name typed on the board finds that player in the column", async ({ page }) => {
  expect(await openCase(page, { name: "Players board", path: BOARD })).toEqual([]);
  await page.getByRole("button", { name: "Choose a player" }).click();
  await expect(sheet(page)).toBeVisible();
  const column = sheet(page).getByRole("combobox", { name: "Search players and games" });
  await column.fill("tatum");
  await expect(page).toHaveURL(/q=tatum/);
  await expect(hits(page).first()).toContainText("Jayson Tatum");
  await sheet(page).getByRole("button", { name: "Clear search" }).click();
  await expect(page).not.toHaveURL(/q=/);
  await expect(sheet(page).locator("[data-column-game]").first()).toBeVisible();
});

test("a misspelled name with a stat opens that player's chart on that stat", async ({ page }) => {
  await openSearch(page);
  await field(page).fill("tatun assists");
  await expect(page).toHaveURL(/q=tatun/);
  await expect(sheet(page).getByRole("button", { name: "Remove Assists" })).toBeVisible();
  await expect(hits(page).first()).toContainText("Jayson Tatum");
  await expect(hits(page).first()).toContainText("AST");
  await expect(hits(page).first().locator("[data-odds]")).toHaveCount(2);
  await expect(hits(page).first().locator("[data-odds-book]")).toHaveAttribute("data-odds-book", "FD");

  await field(page).press("Enter");
  await expect(field(page)).not.toBeFocused();
  await hits(page).first().click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(page).toHaveURL(/player=jayson-tatum/);
  await expect(page).toHaveURL(/cat=AST/);
  // The search stays, without the stat it asked for.
  await expect(page).toHaveURL(/q=tatun(&|$)/);
  await expect(heading(page)).toHaveText("Jayson Tatum");
  await page.getByRole("button", { name: "Change player" }).click();
  await expect(field(page)).toHaveValue("tatun");
  await expect(hits(page).first()).toHaveAttribute("aria-current", "true");
});

test("a matchup expands its game, and a miss offers a way back", async ({ page }) => {
  await openSearch(page);
  await field(page).fill("zzzzzzzz");
  await expect(sheet(page).getByText("No matching players or games")).toBeVisible();
  await sheet(page).getByRole("button", { name: "Clear search" }).click();
  await expect(page).not.toHaveURL(/q=/);

  await field(page).fill("spurs vs grizzlies");
  await expect(hits(page).first()).toContainText("Spurs @ Grizzlies");
  await hits(page).first().click();
  await expect(page).toHaveURL(/game=sas-mem/);
  await expect(page).not.toHaveURL(/q=/);
  await expect(sheet(page).locator('[data-column-game="sas-mem"] [data-column-tile] a')).toHaveAttribute("aria-expanded", "true");

  await field(page).focus();
  await expect(sheet(page).getByRole("listbox", { name: "Recent searches" })).toContainText("Spurs @ Grizzlies");
});

test("a player who is not on this night opens on one that has him", async ({ page }) => {
  await openSearch(page);
  await field(page).fill("jokic");
  await expect(hits(page).first()).toContainText("Nikola Jokic", { timeout: 15_000 });
  await expect(hits(page).first().locator("[data-column-odds]")).toHaveCount(0);
  await hits(page).first().click();
  await expect(page).toHaveURL(/player=nikola-jokic/);
  await expect(page).not.toHaveURL(/date=2026-12-08/);
  await expect(page).toHaveURL(/q=jokic/);
  await expect(heading(page)).toHaveText("Nikola Jokic");
  await expect(page.locator("[data-player-pending]")).toHaveCount(0, { timeout: 15_000 });
  await expect(page.getByText("No player posted")).toHaveCount(0);
});

test("the keyboard reaches the search, walks the results and clears them", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(PLAYER, { waitUntil: "domcontentloaded" });
  await waitForHydrated(page);
  await expect(field(page)).toBeVisible();
  await expect(async () => {
    await page.keyboard.press("/");
    await expect(field(page)).toBeFocused({ timeout: 500 });
  }).toPass();

  await field(page).fill("celtics");
  await expect(hits(page).first()).toHaveAttribute("aria-selected", "true");
  await field(page).press("ArrowDown");
  await expect(hits(page).nth(1)).toHaveAttribute("aria-selected", "true");
  await field(page).press("Escape");
  await expect(field(page)).toHaveValue("");
  await field(page).press("Escape");
  await expect(field(page)).not.toBeFocused();

  await page.keyboard.press("Control+k");
  await expect(field(page)).toBeFocused();
  await field(page).fill("tatum l5");
  await field(page).press("Enter");
  await expect(page).toHaveURL(/player=jayson-tatum/);
  await expect(page).toHaveURL(/window=l5/);
  const open = page.locator('[data-players-column] [data-search-hit][aria-current="true"]');
  await expect(open).toContainText("Jayson Tatum");
  await expect(open).toBeInViewport();

  // The arrow keys step through the kept results, which hold their order.
  await field(page).fill("celtics guards");
  const players = page.locator('[data-players-column] [data-search-hit="player"]');
  await expect(players.nth(1)).toBeVisible();
  const order = await players.evaluateAll((links) => links.map((link) => new URL((link as HTMLAnchorElement).href).searchParams.get("player")));
  await players.first().click();
  await expect(page).toHaveURL(new RegExp(`player=${order[0]}`));
  await page.keyboard.press("ArrowDown");
  await expect(page).toHaveURL(new RegExp(`player=${order[1]}`));
  await expect(players.nth(1)).toHaveAttribute("aria-current", "true");
  await expect(field(page)).toHaveValue("celtics guards");

  await field(page).focus();
  await field(page).press("Escape");
  await expect(page.getByRole("listbox", { name: "Recent searches" })).toBeInViewport();
  await field(page).press("Escape");

  await page.getByRole("tablist", { name: "Market" }).getByRole("tab", { name: "Rebounds" }).click();
  await expect(page.locator('[data-players-column] [data-column-menu="stat"] > button')).toContainText("Rebounds");
});
