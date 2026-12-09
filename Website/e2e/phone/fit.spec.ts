import { expect, test } from "@playwright/test";
import { openCase } from "./audit";
import type { PhoneCase } from "./cases";

/**
 * Rule 11 in `docs/PHONE.md`: names wrap rather than end in "…", and the line
 * and the price are never what gets cut. Every `[data-fit]` text shows whole.
 */
const PAGES: readonly PhoneCase[] = [
  { name: "Leaders", path: "/nba/studio/leaders" },
  { name: "Leaders season", path: "/nba/studio/leaders?window=season" },
  { name: "Matchup scoring share", path: "/nba/studio/matchup?game=nyk-bos&section=share" },
  { name: "Players", path: "/nba/studio/players?player=josh-hart" },
];

const PLAYERS = PAGES[3];
const COURT: PhoneCase = { name: "Matchup court", path: "/nba/studio/matchup?game=nyk-bos&section=court" };

/** Rule 9: where a chart's labels do not fit, the drawing keeps its marks and the figures are listed under it. */
test("the L10 chart shows every game without scrolling", async ({ page }) => {
  expect(await openCase(page, PLAYERS)).toEqual([]);
  const scroller = page.locator('[data-flash="chart"] [data-flash="hit-rate"]').locator("xpath=ancestor::*[contains(@class,'overflow-x-auto')][1]");
  const { scroll, client } = await scroller.evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
  expect(scroll).toBeLessThanOrEqual(client + 1);
  await expect(page.locator('[data-fit="opponent"]')).toHaveCount(10);
});

test("the shot zones are listed under a court with no labels on it", async ({ page }) => {
  expect(await openCase(page, PLAYERS)).toEqual([]);
  const stage = page.locator("section", { has: page.locator('svg[aria-label*="shot zones"]') });
  await expect(stage.locator("button.absolute")).toHaveCount(5);
  for (const pill of await stage.locator("button.absolute").all()) await expect(pill).toBeHidden();
  const rows = stage.locator("li > button");
  await expect(rows).toHaveCount(5);
  for (const row of await rows.all()) expect((await row.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});

test("the court's starters are a list of duels under it", async ({ page }) => {
  expect(await openCase(page, COURT)).toEqual([]);
  const court = page.locator("[data-matchup-court]");
  for (const token of await court.locator("button").all()) await expect(token).toBeHidden();
  const rows = page.getByRole("list", { name: "Starting duels" }).locator("button");
  await expect(rows).toHaveCount(5);
  for (const row of await rows.all()) expect((await row.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await rows.first().click();
  await expect(rows.first()).toHaveAttribute("aria-pressed", "true");
});

const MAP: PhoneCase = { name: "Map", path: "/nba/studio/map" };
const MAP_VIEW: PhoneCase = { name: "Map view", path: "/nba/studio/map?view=map" };

test("the map page opens on the list of games", async ({ page }) => {
  expect(await openCase(page, MAP)).toEqual([]);
  await expect(page.getByRole("radio", { name: "List" })).toHaveAttribute("aria-checked", "true");
  const list = page.getByRole("complementary", { name: "Games" });
  const height = (await list.boundingBox())?.height ?? 0;
  expect(height).toBeGreaterThanOrEqual(page.viewportSize()!.height * 0.6);
  await expect(page.getByRole("img", { name: /on a map/ })).toBeHidden();
});

test("the map's card shows the chosen game whole, and its × leaves no game chosen", async ({ page }) => {
  expect(await openCase(page, MAP_VIEW)).toEqual([]);
  const card = page.getByRole("article", { name: "Chosen game" }).filter({ visible: true });
  await expect(card).toHaveCount(1);
  const cut = await card.evaluate((el) =>
    // The names, records, tip and trip; a logo's fallback letters are left to the logo.
    [...el.querySelectorAll<HTMLElement>("p, p span, span.break-words, span.tabular-nums")].filter((node) => node.scrollWidth > node.clientWidth + 1).map((node) => node.textContent),
  );
  expect(cut).toEqual([]);
  await card.getByRole("button", { name: "Close the game card" }).click();
  await expect(card).toHaveCount(0);
  await expect(page.locator('g[role="button"][aria-pressed="true"]')).toHaveCount(0);
  await page.getByRole("button", { name: "LAL at MEM" }).dispatchEvent("click");
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("Memphis Grizzlies");
});

test("going back to the list keeps the chosen game in view", async ({ page }) => {
  expect(await openCase(page, MAP_VIEW)).toEqual([]);
  const flights = page.locator('g[role="button"]');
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
