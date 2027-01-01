import type { Page } from "@playwright/test";
import { expect, test } from "./phoneTest";
import { openCase } from "./audit";
import type { PhoneCase } from "./cases";
import { projectedMatchup } from "./savedMatchups";

/**
 * The Studio page header on a phone: one 44px crumb row on every page, and on
 * Matchup the night's games above that row and the parent tabs under it.
 * The games and the crumb row fold on a scroll down and come back on a scroll
 * up, so the bars that stay put keep within rule 1 of `docs/PHONE.md`.
 */
const ROW = 44;
const MATCHUP: PhoneCase = { name: "Matchup", path: "/nba/studio/matchup?date=2026-12-10&game=chi-orl" };
const PREGAME: PhoneCase = { name: "Matchup pre-game", path: projectedMatchup().path };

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
    const tabs = shown('[aria-label="Matchup phases"]');
    return {
      topBar: box(shown("header")),
      games: box(shown("[data-header-games]")),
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
  // A final with no saved plays is too short to scroll. Pre-game research is the long Matchup page.
  expect(await openCase(page, PREGAME)).toEqual([]);
  const open = await readHeader(page);
  expect(open.games, "the night's games").not.toBeNull();
  expect(open.games!.bottom, "the games sit above the crumbs").toBeLessThanOrEqual(open.crumbs!.top + 1);
  expect(open.tabs!.bottom - open.topBar!.bottom, "the header under the top bar").toBeLessThanOrEqual(open.games!.height + 2 * ROW + 1);
  await expect(page.locator("[data-night-score]").filter({ visible: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Next game" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Previous game" })).toBeVisible();

  await scrollPage(page, 400);
  await expect.poll(async () => (await readHeader(page)).folded).toBe(true);
  const folded = await readHeader(page);
  expect(Math.abs(folded.tabs!.top - folded.topBar!.bottom), "the tabs sit right under the top bar").toBeLessThanOrEqual(1);

  // The fold resizes the scroll area over a 200ms transition; a scroll read during it counts as that resize, not as a scroll.
  await page.waitForTimeout(300);
  await scrollPage(page, 360);
  await expect.poll(async () => (await readHeader(page)).folded).toBe(false);
});

test("Matchup: a final opens Post-game, with no Odds row", async ({ page }) => {
  expect(await openCase(page, MATCHUP)).toEqual([]);
  await expect(page.getByRole("tab", { name: "Post-game" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Pre-game" })).toHaveCount(0);
  await expect(page.locator('nav[aria-label="Matchup sections"]')).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Odds", exact: true })).toHaveCount(0);
});

test("Matchup: a scheduled game opens Pre-game, and Game is not on the shortcut row", async ({ page }) => {
  expect(await openCase(page, PREGAME)).toEqual([]);
  await expect(page.getByRole("tab", { name: "Pre-game" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Live" })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Post-game" })).toHaveCount(0);
  const tabs = page.locator('nav[aria-label="Matchup sections"]');
  await expect(tabs.getByRole("link", { name: "Game", exact: true })).toHaveCount(0);
  await expect(tabs.getByRole("link", { name: "Odds", exact: true })).toBeVisible();
});

test("Matchup: the chosen tab is kept in view", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await openCase(page, PREGAME)).toEqual([]);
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

test("Players: the jump returns to the current slate in one click", async ({ page }) => {
  expect(await openCase(page, PAGES[2])).toEqual([]);
  // Tonight only while that night is today. Otherwise the jump names the night, such as "Go to Sun Dec 13".
  const jump = page.getByRole("link", { name: /^(Back to tonight|Go to )/ });
  await expect(jump).toBeVisible();
  await jump.click();
  await expect(page).not.toHaveURL(/date=/);
  await expect(jump).toHaveCount(0);
});

test("Players: the game on screen is named in full", async ({ page }) => {
  expect(await openCase(page, PAGES[2])).toEqual([]);
  const game = page.getByRole("button", { name: /Boston Celtics/ });
  await expect(game).toBeVisible();
  await expect(game).toContainText("Atlanta Hawks");
  await expect(game).toContainText("Final");
});

/** Visible night rows in the open date menu, top to bottom. The phone sheet is a dialog named by its title. */
async function visibleNights(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const shown = (el: HTMLElement) => el.getClientRects().length > 0;
    const menu = [...document.querySelectorAll<HTMLElement>('[aria-label="Choose a date"], [role="dialog"]')].find(
      (el) => shown(el) && el.querySelector("[data-choice]"),
    );
    if (!menu) return [];
    const scroller = [...menu.querySelectorAll<HTMLElement>("*")].find((el) => {
      const overflow = getComputedStyle(el).overflowY;
      return (overflow === "auto" || overflow === "scroll") && el.scrollHeight > el.clientHeight + 1;
    });
    const frame = (scroller ?? menu).getBoundingClientRect();
    return [...menu.querySelectorAll<HTMLElement>("[data-choice]")]
      .filter((row) => {
        const box = row.getBoundingClientRect();
        return box.bottom > frame.top + 1 && box.top < frame.bottom - 1;
      })
      .map((row) => row.dataset.choice ?? "");
  });
}

/**
 * Where the current night belongs: third. The menu lists one month, so on the
 * 1st and 2nd there are fewer nights above it and the list starts at the top.
 */
async function pinnedPlace(page: Page, night: string): Promise<number> {
  const nights = await page.locator("[data-choice]").filter({ visible: true }).evaluateAll((rows) => rows.map((row) => (row as HTMLElement).dataset.choice ?? ""));
  expect(nights).toContain(night);
  return Math.min(2, nights.indexOf(night));
}

test("the date menu opens with the current slate night as the third row", async ({ page }) => {
  expect(await openCase(page, PAGES[0])).toEqual([]);
  await page.locator('nav[aria-label="Context"]').getByRole("button").filter({ visible: true }).first().click();
  const menu = page.getByRole("dialog", { name: "Choose a date" }).or(page.locator('[aria-label="Choose a date"]'));
  await expect(menu.first()).toBeVisible();
  const anchor = await page.locator("[data-autofocus]").filter({ visible: true }).getAttribute("data-choice");
  expect(anchor).toBeTruthy();
  const place = await pinnedPlace(page, anchor!);
  await expect.poll(() => visibleNights(page).then((rows) => rows[place] ?? "")).toBe(anchor);
});

test("the date menu still puts the current slate night third from another night", async ({ page }) => {
  expect(await openCase(page, { name: "Games older night", path: "/nba/studio?date=2026-12-12" })).toEqual([]);
  await page.locator('nav[aria-label="Context"]').getByRole("button").filter({ visible: true }).first().click();
  const anchor = await page.locator("[data-autofocus]").filter({ visible: true }).getAttribute("data-choice");
  expect(anchor).toBeTruthy();
  const place = await pinnedPlace(page, anchor!);
  await expect.poll(() => visibleNights(page).then((rows) => rows[place] ?? "")).toBe(anchor);
});
