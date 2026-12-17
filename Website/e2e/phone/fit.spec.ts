import { expect, test } from "@playwright/test";
import { openCase } from "./audit";
import type { PhoneCase } from "./cases";

/**
 * Rule 11 in `docs/PHONE.md`: names wrap rather than end in "…", and the line
 * and the price are never what gets cut. Every `[data-fit]` text shows whole.
 */
/** Dec 10 keeps the rows these checks measure. An unpinned Leaders follows the clock and can open a night with no props. */
const LEADERS = "/nba/studio/leaders?date=2026-12-10";
const PAGES: readonly PhoneCase[] = [
  { name: "Leaders", path: LEADERS },
  { name: "Leaders season", path: `${LEADERS}&window=season` },
  { name: "Players", path: "/nba/studio/players?player=jayson-tatum&date=2026-12-08&game=bos-atl" },
];

const PLAYERS = PAGES[2];
/** Dec 14 has a game and no posted lineup, so the court and the share are still empty. */
const UNPOSTED = "/nba/studio/matchup?date=2026-12-14&game=bkn-det";
/** Dec 13 has a projected lineup, so the court names it as expected. */
const PROJECTED: PhoneCase = { name: "Matchup expected court", path: "/nba/studio/matchup?date=2026-12-13&game=bos-bkn&section=court" };
const SHARE: PhoneCase = { name: "Matchup empty share", path: `${UNPOSTED}&section=share` };
const COURT: PhoneCase = { name: "Matchup court", path: "/nba/studio/matchup?date=2026-12-10&game=chi-orl&section=court" };
const EMPTY_COURT: PhoneCase = { name: "Matchup empty court", path: `${UNPOSTED}&section=court` };
const FINAL_COURT: PhoneCase = { name: "Matchup final court", path: "/nba/studio/matchup?date=2026-12-08&game=bos-atl&section=court" };
const FINAL_SHARE: PhoneCase = { name: "Matchup final share", path: "/nba/studio/matchup?date=2026-12-08&game=bos-atl&section=share" };

/** Rule 9: where a chart's labels do not fit, the drawing keeps its marks and the figures are listed under it. */
test("the L10 chart shows every game without scrolling", async ({ page }) => {
  expect(await openCase(page, PLAYERS)).toEqual([]);
  const scroller = page.locator(".trend-plot").filter({ visible: true });
  const { scroll, client } = await scroller.evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
  expect(scroll).toBeLessThanOrEqual(client + 1);
  // Ten played games, plus the missed night that falls inside them. The other windows stay in the page, hidden.
  await expect(page.locator('[data-fit="opponent"]').filter({ visible: true })).toHaveCount(11);
});

test("the shot zones are listed under a court with no labels on it", async ({ page }) => {
  expect(await openCase(page, PLAYERS)).toEqual([]);
  const stage = page.locator("section", { has: page.locator('svg[aria-label*="shot zones"]') });
  const pills = stage.locator("label.absolute");
  await expect(pills).toHaveCount(5);
  for (const pill of await pills.all()) await expect(pill).toBeHidden();
  const rows = stage.locator("ul li > label");
  await expect(rows).toHaveCount(5);
  for (const row of await rows.all()) expect((await row.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});

test("the court waits until both teams are posted", async ({ page }) => {
  expect(await openCase(page, EMPTY_COURT)).toEqual([]);
  await expect(page.locator("[data-matchup-court]")).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Starting duels" })).toHaveCount(0);
  await expect(page.getByText("Expected starters")).toHaveCount(0);
  const notice = page.getByText("The court appears once both teams are posted.");
  await expect(notice).toBeVisible();
  const cut = await notice.evaluate((el) => el.scrollWidth > el.clientWidth + 1);
  expect(cut).toBe(false);
});

test("an expected lineup names itself, and the words are not cut off", async ({ page }) => {
  expect(await openCase(page, PROJECTED)).toEqual([]);
  await expect(page.locator("[data-matchup-court]")).toBeVisible();
  for (const words of ["Expected starters", "Not locked in"]) {
    const notice = page.getByText(words, { exact: true }).first();
    await expect(notice).toBeVisible();
    const cut = await notice.evaluate((el) => el.scrollWidth > el.clientWidth + 1);
    expect(cut).toBe(false);
  }
});

test("a finished lineup is not labeled as still expected", async ({ page }) => {
  // Dec 10 was the projected Chicago lineup. It is final now, and no saved night is still projected.
  expect(await openCase(page, COURT)).toEqual([]);
  await expect(page.locator("[data-matchup-court]")).toBeVisible();
  await expect(page.getByText("The court appears once both teams are posted.")).toHaveCount(0);
  await expect(page.getByText("Expected starters", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Not locked in", { exact: true })).toHaveCount(0);
});

test("a played game draws both starting fives", async ({ page }) => {
  expect(await openCase(page, FINAL_COURT)).toEqual([]);
  await expect(page.locator("[data-matchup-court]")).toBeVisible();
  const duels = page.getByRole("list", { name: "Starting duels" });
  await expect(duels).toBeVisible();
  await expect(duels.locator("[data-duel]")).toHaveCount(5);
  await expect(page.getByText("The court appears once both teams are posted.")).toHaveCount(0);
  await expect(page.getByText("Expected starters")).toHaveCount(0);
});

test("the scoring share says when a team has no games in the sample", async ({ page }) => {
  expect(await openCase(page, SHARE)).toEqual([]);
  for (const abbr of ["BKN", "DET"]) {
    const notice = page.getByText(`${abbr} has no games in this sample.`).filter({ visible: true });
    await expect(notice).toHaveCount(1);
    const cut = await notice.evaluate((el) => el.scrollWidth > el.clientWidth + 1);
    expect(cut).toBe(false);
  }
});

test("a played game names each team's scoring share", async ({ page }) => {
  expect(await openCase(page, FINAL_SHARE)).toEqual([]);
  await expect(page.getByText("BOS has no games in this sample.")).toHaveCount(0);
  await expect(page.getByText("ATL has no games in this sample.")).toHaveCount(0);
  await expect(page.getByText(/\d+%/).filter({ visible: true }).first()).toBeVisible();
});

const MAP: PhoneCase = { name: "Map", path: "/nba/studio/map" };
const MAP_VIEW: PhoneCase = { name: "Map view", path: "/nba/studio/map?view=map" };
/** Dec 10 is the saved night that still has Utah at the Lakers. Tonight is a later slate. */
const MAP_NIGHT: PhoneCase = { name: "Map view", path: "/nba/studio/map?date=2026-12-10&view=map" };

test("the map page opens on the list of games", async ({ page }) => {
  expect(await openCase(page, MAP)).toEqual([]);
  await expect(page.getByRole("radio", { name: "List" })).toBeChecked();
  const list = page.getByRole("complementary", { name: "Games" });
  const height = (await list.boundingBox())?.height ?? 0;
  expect(height).toBeGreaterThanOrEqual(page.viewportSize()!.height * 0.6);
  await expect(page.getByRole("img", { name: /on a map/ })).toBeHidden();
});

test("the map's card shows the chosen game whole, and its × leaves no game chosen", async ({ page }) => {
  expect(await openCase(page, MAP_NIGHT)).toEqual([]);
  const card = page.getByRole("article", { name: "Chosen game" }).filter({ visible: true });
  await expect(card).toHaveCount(1);
  const cut = await card.evaluate((el) =>
    // The names, records, tip and trip; a logo's fallback letters are left to the logo.
    [...el.querySelectorAll<HTMLElement>("p, p span, span.break-words, span.tabular-nums")].filter((node) => node.scrollWidth > node.clientWidth + 1).map((node) => node.textContent),
  );
  expect(cut).toEqual([]);
  await card.getByRole("button", { name: "Close the game card" }).click();
  await expect(card).toHaveCount(0);
  await expect(page.locator('a[role="button"][aria-pressed="true"]')).toHaveCount(0);
  const flight = page
    .locator('svg[aria-label*="on a map"]')
    .locator('a[role="button"][aria-label="UTA at LAL"]')
    .filter({ has: page.locator('path[stroke="transparent"]') });
  await flight.dispatchEvent("click");
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("Los Angeles Lakers");
});

test("going back to the list keeps the chosen game in view", async ({ page }) => {
  expect(await openCase(page, MAP_VIEW)).toEqual([]);
  const flights = page.locator('a[role="button"]');
  await flights.last().dispatchEvent("click");
  await page.getByRole("radio", { name: "List" }).click();
  const chosen = page.getByRole("complementary", { name: "Games" }).locator('article[aria-current="true"]');
  await expect(chosen).toBeInViewport();
});

test("a desktop window keeps the list beside the map and the card on it", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(MAP_VIEW.path);
  await expect(page.getByRole("radiogroup", { name: "Show" })).toBeHidden();
  const list = await page.getByRole("complementary", { name: "Games" }).boundingBox();
  const map = await page.getByRole("img", { name: /on a map/ }).boundingBox();
  expect(list && map && list.x + list.width <= map.x + 1).toBe(true);
  expect(list?.width).toBe(384);
  await expect(page.getByRole("article", { name: "Chosen game" }).filter({ visible: true })).toHaveCount(1);
});

for (const phoneCase of PAGES) {
  test(`${phoneCase.name} shows every name, line and price whole`, async ({ page }) => {
    expect(await openCase(page, phoneCase)).toEqual([]);
    const texts = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("[data-fit]")].map((el) => ({
        text: el.textContent ?? "",
        cut: el.scrollWidth > el.clientWidth + 1,
      })),
    );
    expect(texts.length).toBeGreaterThan(0);
    expect(texts.filter((entry) => entry.cut)).toEqual([]);
  });
}

test("each Leaders price shows the side, the line and the price", async ({ page }) => {
  expect(await openCase(page, PAGES[0])).toEqual([]);
  const prices = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-fit="line"]')].map((line) => ({
      line: line.innerText,
      price: line.parentElement?.querySelector<HTMLElement>('[data-fit="price"]')?.innerText ?? "",
    })),
  );
  expect(prices.length).toBeGreaterThan(0);
  for (const { line, price } of prices) {
    expect(line).toMatch(/^(Over|Under) \d+(\.\d+)? \S/);
    expect(price).toMatch(/^[+-]?\d+$/);
  }
});
