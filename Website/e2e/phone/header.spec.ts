import { expect, test, type Page } from "@playwright/test";
import { openCase } from "./audit";
import type { PhoneCase } from "./cases";

/**
 * The Studio page header on a phone: one 44px crumb row on every page, and on
 * Matchup the section tabs under it. The crumb row folds on a scroll down and
 * comes back on a scroll up, so the bars that stay put keep within rule 1 of
 * `docs/PHONE.md`.
 */
const ROW = 44;
const MATCHUP: PhoneCase = { name: "Matchup", path: "/nba/studio/matchup?game=chi-orl" };

const PAGES: readonly PhoneCase[] = [
  { name: "Games", path: "/nba/studio" },
  MATCHUP,
  { name: "Players", path: "/nba/studio/players?player=jayson-tatum&date=2026-12-08&game=bos-atl" },
  { name: "Leaders", path: "/nba/studio/leaders" },
];

/** The boxes of the header's parts, as the page shows them now. */
function readHeader(page: Page) {
  return page.evaluate(() => {
    const shown = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)].find((el) => el.getClientRects().length > 0);
    const box = (el: Element | undefined) => (el ? el.getBoundingClientRect().toJSON() : null);
    const tabs = shown('nav[aria-label="Matchup sections"]');
    return {
      topBar: box(shown("header")),
      crumbs: box(shown('nav[aria-label="Context"]')),
      tabs: box(tabs),
      folded: document.querySelector("[data-collapsed]")?.getAttribute("data-collapsed") === "true",
    };
  });
}

/** Scrolls the page's main scroll area to `top`. */
function scrollPage(page: Page, top: number) {
  return page.evaluate((to) => {
    const scrolls = (el: HTMLElement) => /^(auto|scroll)$/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1;
    const area = [...document.querySelectorAll<HTMLElement>("main *")].filter(scrolls).sort((a, b) => b.clientHeight - a.clientHeight)[0];
    area.scrollTop = to;
  }, top);
}

for (const phoneCase of PAGES) {
  test(`${phoneCase.name}: the crumb row is one tap target tall`, async ({ page }) => {
    expect(await openCase(page, phoneCase)).toEqual([]);
    const { crumbs } = await readHeader(page);
    expect(crumbs).not.toBeNull();
    expect(Math.round(crumbs!.height)).toBe(ROW);
  });
}

test("Matchup: the crumb row folds on a scroll down and comes back on a scroll up", async ({ page }) => {
  expect(await openCase(page, MATCHUP)).toEqual([]);
  const open = await readHeader(page);
  expect(open.tabs!.bottom - open.topBar!.bottom, "the header under the top bar").toBeLessThanOrEqual(2 * ROW + 1);

  await scrollPage(page, 400);
  await expect.poll(async () => (await readHeader(page)).folded).toBe(true);
  const folded = await readHeader(page);
  expect(Math.abs(folded.tabs!.top - folded.topBar!.bottom), "the tabs sit right under the top bar").toBeLessThanOrEqual(1);

  // The fold resizes the scroll area over a 200ms transition; a scroll read during it counts as that resize, not as a scroll.
  await page.waitForTimeout(300);
  await scrollPage(page, 360);
  await expect.poll(async () => (await readHeader(page)).folded).toBe(false);
});

test("Matchup: the chosen tab is kept in view", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await openCase(page, MATCHUP)).toEqual([]);
  const tabs = page.locator('nav[aria-label="Matchup sections"]');
  const inRow = async (name: string) => {
    const [row, tab] = await Promise.all([tabs.boundingBox(), tabs.getByRole("link", { name, exact: true }).boundingBox()]);
    return tab!.x >= row!.x - 1 && tab!.x + tab!.width <= row!.x + row!.width + 1;
  };

  // Chosen by script: Playwright's WebKit does not scroll a sideways row to reach a tab, where a finger would swipe it.
  const choose = (name: string) => tabs.getByRole("link", { name, exact: true }).evaluate((tab: HTMLElement) => tab.click());

  await choose("Injuries");
  await expect(tabs.getByRole("link", { name: "Injuries", exact: true })).toHaveAttribute("aria-current", "location");
  await expect.poll(() => inRow("Injuries")).toBe(true);

  await choose("Odds");
  await expect(tabs.getByRole("link", { name: "Odds", exact: true })).toHaveAttribute("aria-current", "location");
  await expect.poll(() => inRow("Odds")).toBe(true);
});

test("Players: the date crumb is in full view", async ({ page }) => {
  expect(await openCase(page, PAGES[2])).toEqual([]);
  const crumbs = page.locator('nav[aria-label="Context"]');
  const [row, date] = await Promise.all([crumbs.boundingBox(), crumbs.getByRole("button", { name: /Dec 8/ }).boundingBox()]);
  expect(date!.x).toBeGreaterThanOrEqual(row!.x);
});

test("Players: Tonight returns to the current slate in one click", async ({ page }) => {
  expect(await openCase(page, PAGES[2])).toEqual([]);
  const tonight = page.getByRole("button", { name: "Back to tonight" });
  await expect(tonight).toBeVisible();
  await tonight.click();
  await expect(page).not.toHaveURL(/date=/);
  await expect(tonight).toHaveCount(0);
});

test("2025 opens last season and does not show a 2026-27 game", async ({ page }) => {
  await page.goto("/nba/studio?season=2025");
  await expect(page.getByRole("radio", { name: "2025" })).toBeChecked();
  await expect(page.getByRole("button", { name: "Sat Jun 13" })).toBeVisible();
  await expect(page.getByText("Spurs").first()).toBeVisible();
  await expect(page.getByText("Magic")).toHaveCount(0);
});

test("Players: the game on screen is named in full", async ({ page }) => {
  expect(await openCase(page, PAGES[2])).toEqual([]);
  const game = page.getByRole("button", { name: /Boston Celtics/ });
  await expect(game).toBeVisible();
  await expect(game).toContainText("Atlanta Hawks");
  await expect(game).toContainText("Final");
});
