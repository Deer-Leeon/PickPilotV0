import { expect, test } from "@playwright/test";
import { openCase } from "./audit";
import type { PhoneCase } from "./cases";

/**
 * Rule 7 in `docs/PHONE.md`: the tab bar and the sheets stay clear of the
 * iPhone's home indicator. Playwright cannot give a page a real one, so
 * `--safe-bottom` stands in for it, at the 34px an iPhone reserves.
 */
const HOME_BAR = 34;
const TAB_HEIGHT = 56;

const TAB_BAR_PAGES: readonly PhoneCase[] = [
  { name: "Games", path: "/nba/studio" },
  { name: "Matchup", path: "/nba/studio/matchup?date=2026-12-10&game=chi-orl" },
  { name: "Players", path: "/nba/studio/players?player=jayson-tatum&date=2026-12-08&game=bos-atl" },
  { name: "Leaders", path: "/nba/studio/leaders" },
  { name: "Map", path: "/nba/studio/map" },
];

const TAB_BAR_SLIP = 'nav[aria-label="Studio"] [data-panel-trigger="slip"]';
const STAND_OUTS = '[data-panel-trigger="standOuts"]';

const SHEETS: readonly PhoneCase[] = [
  { name: "Games slip", path: "/nba/studio", click: TAB_BAR_SLIP },
  { name: "Map slip", path: "/nba/studio/map", click: TAB_BAR_SLIP },
  { name: "Matchup stand outs", path: "/nba/studio/matchup?date=2026-12-10&game=chi-orl", click: STAND_OUTS },
];

for (const phoneCase of TAB_BAR_PAGES) {
  test(`${phoneCase.name}: the tab bar clears the home bar`, async ({ page }) => {
    expect(await openCase(page, phoneCase, { safeBottom: HOME_BAR })).toEqual([]);
    const tabs = await page.evaluate(() => {
      const bar = [...document.querySelectorAll<HTMLElement>('nav[aria-label="Studio"]')].find((nav) => nav.getClientRects().length > 0);
      return bar ? [...bar.querySelectorAll<HTMLElement>("a, button")].map((tab) => ({ name: tab.textContent?.trim() ?? "", ...tab.getBoundingClientRect().toJSON() })) : [];
    });
    const screen = page.viewportSize()!.height;
    expect(tabs.map((tab) => tab.name)).toEqual(expect.arrayContaining(["Games", "Players", "Leaders"]));
    for (const tab of tabs) {
      expect.soft(tab.height, `${tab.name} keeps its height`).toBeGreaterThanOrEqual(TAB_HEIGHT - 1);
      expect.soft(tab.bottom, `${tab.name} stays above the home bar`).toBeLessThanOrEqual(screen - HOME_BAR + 1);
    }
  });
}

for (const phoneCase of SHEETS) {
  test(`${phoneCase.name}: the sheet's end clears the home bar`, async ({ page }) => {
    expect(await openCase(page, phoneCase, { safeBottom: HOME_BAR })).toEqual([]);
    const end = await page.evaluate(() => {
      const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
      const scroller = [...dialog.querySelectorAll<HTMLElement>("*")].find((el) => /^(auto|scroll)$/.test(getComputedStyle(el).overflowY)) ?? dialog;
      scroller.scrollTop = scroller.scrollHeight;
      const bottoms = [...scroller.querySelectorAll<HTMLElement>("*")]
        .filter((el) => el.getClientRects().length > 0 && el.getBoundingClientRect().height > 0)
        .map((el) => el.getBoundingClientRect().bottom);
      return { content: Math.max(...bottoms), sheet: dialog.getBoundingClientRect().bottom };
    });
    const screen = page.viewportSize()!.height;
    expect(end.sheet, "the sheet rises from the bottom").toBeGreaterThanOrEqual(screen - 1);
    expect(end.content, "its last line stays above the home bar").toBeLessThanOrEqual(screen - HOME_BAR + 1);
  });
}
