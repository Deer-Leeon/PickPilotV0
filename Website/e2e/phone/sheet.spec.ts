import type { Page } from "@playwright/test";
import { expect, test } from "./phoneTest";
import { openCase } from "./audit";
import type { PhoneCase } from "./cases";

/**
 * Rule 10 in `docs/PHONE.md`: every Studio sheet on a phone is the one bottom
 * sheet, with a grab handle, one title row and a 44px close button, and it
 * closes by a swipe down, the close button or Escape.
 */
const TAP = 44;
const STAND_OUTS_TRIGGER = '[data-panel-trigger="standOuts"]';
const STAND_OUTS: PhoneCase = { name: "Games stand outs", path: "/nba/studio", click: STAND_OUTS_TRIGGER };

const SHEETS: readonly PhoneCase[] = [
  STAND_OUTS,
  { name: "Games slip", path: "/nba/studio", click: '[data-panel-trigger="slip"]' },
  { name: "Players change player", path: "/nba/studio/players?player=jayson-tatum&date=2026-12-08&game=bos-atl", open: "Change player" },
  { name: "Players board choose player", path: "/nba/studio/players?date=2026-12-10", open: "Choose a player" },
  { name: "Players board games", path: "/nba/studio/players?date=2026-12-10", click: '[data-board-menu="games"] > button' },
  { name: "Players board stat menu", path: "/nba/studio/players?date=2026-12-10", click: '[data-board-menu="stats"] > button' },
  { name: "Players board sample", path: "/nba/studio/players?date=2026-12-10", click: '[data-board-menu="sample"] > button' },
  { name: "Players board sort", path: "/nba/studio/players?date=2026-12-10", click: '[data-board-menu="sort"] > button' },
  { name: "College Players change player", path: "/cbb/studio/players", open: "Change player" },
  { name: "Players all markets", path: "/nba/studio/players?player=jayson-tatum&date=2026-12-08&game=bos-atl", open: "All markets" },
  { name: "Players filters", path: "/nba/studio/players?player=jayson-tatum&date=2026-12-08&game=bos-atl", open: "Filters" },
  { name: "Games date menu", path: "/nba/studio", click: 'nav[aria-label="Context"] button' },
  { name: "Map slip", path: "/nba/studio/map", click: '[data-panel-trigger="slip"]' },
];

/** The open sheet's handle, title row, close button and the other controls in its title row. */
function readSheet(page: Page) {
  return page.evaluate(() => {
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
    const row = dialog.querySelector<HTMLElement>("[data-sheet-title-row]");
    const close = dialog.querySelector<HTMLElement>('[aria-label="Close"]');
    const others = row ? [...row.querySelectorAll<HTMLElement>("a, button")].filter((el) => el !== close) : [];
    const shown = dialog.cloneNode(true) as HTMLElement;
    shown.querySelectorAll(".sr-only").forEach((el) => el.remove());
    return {
      handles: dialog.querySelectorAll("[data-sheet-handle]").length,
      rows: dialog.querySelectorAll("[data-sheet-title-row]").length,
      close: close?.getBoundingClientRect().toJSON() ?? null,
      others: others.map((el) => el.getBoundingClientRect().toJSON()),
      /** What it shows, without the words only screen readers get. */
      text: shown.textContent ?? "",
    };
  });
}

/** Drags the sheet's handle down by `distance` px with the mouse, slowly enough not to count as a flick, holding still before letting go. */
async function dragHandle(page: Page, distance: number) {
  const box = (await page.locator("[data-sheet-handle]").boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let step = 1; step <= 10; step++) {
    await page.mouse.move(x, y + (distance * step) / 10);
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(120);
  await page.mouse.up();
}

const dialogs = (page: Page) => page.locator('[role="dialog"]');

for (const phoneCase of SHEETS) {
  test(`${phoneCase.name}: one handle, one title row and a 44px close`, async ({ page }) => {
    expect(await openCase(page, phoneCase)).toEqual([]);
    const sheet = await readSheet(page);
    expect(sheet.handles).toBe(1);
    expect(sheet.rows).toBe(1);
    expect(sheet.close).not.toBeNull();
    expect(Math.round(sheet.close!.width)).toBeGreaterThanOrEqual(TAP);
    expect(Math.round(sheet.close!.height)).toBeGreaterThanOrEqual(TAP);
    for (const other of sheet.others) {
      expect(other.right <= sheet.close!.left + 0.5 || other.left >= sheet.close!.right - 0.5, "the close button overlaps nothing").toBe(true);
    }
  });
}

test("Stand Outs is named once in its sheet", async ({ page }) => {
  expect(await openCase(page, STAND_OUTS)).toEqual([]);
  const { text } = await readSheet(page);
  expect(text.match(/Stand Outs/g)).toHaveLength(1);
});

test("a long drag on the handle closes the sheet and hands focus back", async ({ page }) => {
  expect(await openCase(page, STAND_OUTS)).toEqual([]);
  await dragHandle(page, 200);
  await expect(dialogs(page)).toHaveCount(0);
  await expect
    .poll(() => page.evaluate((selector) => document.activeElement?.matches(selector) ?? false, STAND_OUTS_TRIGGER))
    .toBe(true);
});

test("a short drag on the handle springs back", async ({ page }) => {
  expect(await openCase(page, STAND_OUTS)).toEqual([]);
  await dragHandle(page, 20);
  await page.waitForTimeout(300);
  await expect(dialogs(page)).toHaveCount(1);
  expect(await dialogs(page).evaluate((el) => el.style.transform)).toBe("");
});

test("Escape closes the sheet", async ({ page }) => {
  expect(await openCase(page, STAND_OUTS)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(dialogs(page)).toHaveCount(0);
});

test("a pull down on the body closes the sheet when it is scrolled to the top", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "touch is sent through the Chrome DevTools Protocol");
  expect(await openCase(page, STAND_OUTS)).toEqual([]);
  const start = await page.evaluate(() => {
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
    const body = [...dialog.querySelectorAll<HTMLElement>("*")].find((el) => /^(auto|scroll)$/.test(getComputedStyle(el).overflowY))!;
    body.scrollTop = 0;
    const box = body.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + 24 };
  });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", y: number) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: start.x, y }] });
  await touch("touchStart", start.y);
  for (let step = 1; step <= 10; step++) {
    await touch("touchMove", start.y + step * 20);
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(120);
  await touch("touchEnd", start.y + 200);
  await expect(dialogs(page)).toHaveCount(0);
});
