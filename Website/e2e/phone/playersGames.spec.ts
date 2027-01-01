import type { Locator } from "@playwright/test";
import { openCase } from "./audit";
import { expect, test, waitForHydrated, type Page } from "./phoneTest";
import { markedPlayers } from "./savedMatchups";

/**
 * Rule 14: a game expanded or narrowed on Players is in the address, so Back
 * restores it. On a phone the games open in a sheet. From a 48rem page they
 * are a column. Each row carries its book, line and both prices.
 */
const PLAYER = "/nba/studio/players?player=jayson-tatum&date=2026-12-08";
const sheet = (page: Page) => page.locator('[role="dialog"]');
const games = (page: Page) => page.locator("[data-column-game]").filter({ visible: true });
const tile = (page: Page, game: string) => page.locator(`[data-column-game="${game}"] [data-column-tile] a`).filter({ visible: true });
const roster = (page: Page, game: string) => page.locator(`[data-column-game="${game}"] a[aria-label^="Show "]`).filter({ visible: true });
const menu = (page: Page, name: "stat" | "games") => page.locator(`[data-column-menu="${name}"] > button`).filter({ visible: true });
const choice = (page: Page, value: string) => page.locator(`[data-choice="${value}"]`).filter({ visible: true });
const heading = (page: Page) => page.locator("[data-page-scroller] h2").filter({ visible: true }).first();
const player = (page: Page, name: string) => page.locator(`[data-column-player] a[aria-label="Show ${name}"]`).filter({ visible: true });
const PRICE = /^[-+]\d+$/;

/** The book, line and prices on every row in view. */
const odds = (rows: Locator) =>
  rows.evaluateAll((links) =>
    links.map((link) => {
      const price = (side: string) => link.querySelector(`[data-odds="${side}"]`)?.lastElementChild?.textContent ?? null;
      return { book: link.querySelector("[data-odds-book] [title]")?.getAttribute("title") ?? null, line: link.querySelector("[data-odds-line]")?.textContent ?? null, over: price("over"), under: price("under") };
    }),
  );
const OPEN = { name: "Players change player", path: PLAYER, open: "Change player" };

test("a game expands in place and Back restores it", async ({ page }) => {
  expect(await openCase(page, OPEN)).toEqual([]);
  await expect(page.locator("[data-players-column]")).toBeHidden();
  await tile(page, "sas-mem").click();
  await expect(page).toHaveURL(/game=sas-mem/);
  await expect(tile(page, "sas-mem")).toHaveAttribute("aria-expanded", "true");
  await expect(roster(page, "sas-mem").first()).toBeVisible();
  await expect(games(page)).toHaveCount(2);

  await tile(page, "bos-atl").click();
  // Safari holds back quick address changes, so wait for this one before the next tap.
  await expect(page).not.toHaveURL(/game=/);
  await expect(tile(page, "bos-atl")).toHaveAttribute("aria-expanded", "true");
  await expect(tile(page, "sas-mem")).toHaveAttribute("aria-expanded", "false");
  await expect(roster(page, "sas-mem")).toHaveCount(0);

  await tile(page, "bos-atl").click();
  await expect(page).toHaveURL(/game=all/);
  await expect(tile(page, "bos-atl")).toHaveAttribute("aria-expanded", "false");

  await page.goBack();
  await expect(page).not.toHaveURL(/game=/);
  await expect(tile(page, "bos-atl")).toHaveAttribute("aria-expanded", "true");
});

test("the games menu narrows the list to one game and brings the rest back", async ({ page }) => {
  expect(await openCase(page, OPEN)).toEqual([]);
  await menu(page, "games").click();
  await expect(sheet(page)).toHaveCount(1);
  await choice(page, "sas-mem").click();
  await expect(page).toHaveURL(/only=1/);
  await expect(games(page)).toHaveCount(1);
  await expect(menu(page, "games")).toContainText("SAS @ MEM");

  await menu(page, "games").click();
  await choice(page, "").click();
  await expect(page).not.toHaveURL(/only=/);
  await expect(games(page)).toHaveCount(2);
  await expect(tile(page, "sas-mem")).toHaveAttribute("aria-expanded", "true");

  await page.goBack();
  await expect(page).toHaveURL(/only=1/);
  await expect(games(page)).toHaveCount(1);

  // The menu clears a search.
  await page.getByRole("combobox", { name: "Search players and games" }).fill("tatum");
  await expect(page).toHaveURL(/q=tatum/);
  await menu(page, "games").click();
  await choice(page, "sas-mem").click();
  await expect(page).not.toHaveURL(/q=/);
  await expect(tile(page, "sas-mem")).toHaveAttribute("aria-expanded", "true");
});

test("the stat menu changes the lines and carries over to the next player", async ({ page }) => {
  expect(await openCase(page, OPEN)).toEqual([]);
  await menu(page, "stat").click();
  await expect(sheet(page)).toHaveCount(1);
  await choice(page, "AST").click();
  await expect(page).toHaveURL(/cat=AST/);
  await expect(roster(page, "bos-atl").first()).toContainText("AST");
  await page.goBack();
  await expect(page).not.toHaveURL(/cat=/);
  await page.goForward();
  await expect(page).toHaveURL(/cat=AST/);

  await roster(page, "bos-atl").first().click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(page).toHaveURL(/cat=AST/);
  await page.getByRole("button", { name: "Change player" }).click();
  await expect(menu(page, "stat")).toContainText("Assists");
  await roster(page, "bos-atl").nth(1).click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(page).toHaveURL(/cat=AST/);
});

test("Change player opens on his game and keeps him until another is chosen", async ({ page }) => {
  expect(await openCase(page, { name: "Players", path: PLAYER })).toEqual([]);
  await page.getByRole("button", { name: "Change player" }).click();
  await expect(tile(page, "bos-atl")).toHaveAttribute("aria-expanded", "true");
  await expect(sheet(page).getByRole("link", { name: "Show Jayson Tatum" })).toHaveAttribute("aria-current", "true");

  await tile(page, "bos-atl").click();
  await expect(page).toHaveURL(/game=all/);
  await tile(page, "sas-mem").click();
  await expect(page).toHaveURL(/game=sas-mem/);
  await expect(heading(page)).toHaveText("Jayson Tatum");

  const next = roster(page, "sas-mem").first();
  const name = (await next.getAttribute("aria-label"))!.replace(/^Show /, "");
  await next.click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(heading(page)).toHaveText(name);
  await expect(page).not.toHaveURL(/game=/);
});

test("a desktop window keeps the games beside the chart", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(PLAYER, { waitUntil: "domcontentloaded" });
  await waitForHydrated(page);
  await expect(page.locator("[data-players-column]")).toBeVisible();
  await expect(async () => {
    await tile(page, "sas-mem").click();
    await expect(page).toHaveURL(/game=sas-mem/, { timeout: 1000 });
  }).toPass();
  await expect(page.getByRole("combobox", { name: "Search players and games" })).toHaveCount(1);

  await menu(page, "games").click();
  const box = (await choice(page, "sas-mem").boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  await page.keyboard.press("Escape");

  await tile(page, "sas-mem").click();
  await expect(roster(page, "sas-mem")).toHaveCount(0);

  // The stat menu opens on a choice far down its list.
  await menu(page, "stat").click();
  await choice(page, "H1PTS").click();
  await expect(page).toHaveURL(/cat=H1PTS/);
  await menu(page, "stat").click();
  await expect(choice(page, "H1PTS")).toBeInViewport({ ratio: 0.9 });
});

test("every row's prices follow the stat and match the chart it opens", async ({ page }) => {
  expect(await openCase(page, OPEN)).toEqual([]);
  const rows = roster(page, "bos-atl");
  const points = await odds(rows);
  expect(points.length).toBeGreaterThan(0);
  for (const { book, line, over, under } of points) {
    expect(book).toBe("FanDuel");
    expect(line).toMatch(/ PTS$/);
    expect(over).toMatch(PRICE);
    expect(under).toMatch(PRICE);
  }

  const white = player(page, "Derrick White");
  const [before] = await odds(white);
  await menu(page, "stat").click();
  await choice(page, "AST").click();
  await expect(page).toHaveURL(/cat=AST/);
  await expect(white.locator("[data-odds-line]")).toHaveText(/ AST$/);
  const assists = await odds(rows);
  for (const { book, line, over, under } of assists) {
    expect(book).toBe("FanDuel");
    expect(line).toMatch(/ AST$/);
    expect(over).toMatch(PRICE);
    expect(under).toMatch(PRICE);
  }
  const [after] = await odds(white);
  expect(after!.over).not.toBe(before!.over);
  expect(after!.under).not.toBe(before!.under);
  await expect(white).toHaveAccessibleDescription(new RegExp(`over \\${after!.over}, under \\${after!.under}, at FanDuel`));

  // The prices are part of the link.
  await white.locator('[data-odds="under"]').click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(heading(page)).toHaveText("Derrick White");
  for (const side of ["over", "under"] as const) {
    await expect(page.locator(`button[aria-label^="Derrick White ${side} ${after!.line} at ${after![side]}"]`).first()).toBeAttached({ timeout: 15_000 });
  }
});

test("the widest line and prices fit the column at 1280px", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${PLAYER}&cat=PRA&stat=PRA`, { waitUntil: "domcontentloaded" });
  await waitForHydrated(page);
  await expect(page.locator("html")).toHaveAttribute("data-panel", /.+/);
  const rows = page.locator("[data-players-column] [data-column-odds]");
  await expect(rows.first()).toBeVisible();
  await expect(rows.first()).toContainText("PRA");

  expect(await misfits(rows, false)).toEqual([]);

  // A row with an injury mark keeps its whole width for the prices.
  expect(await openCase(page, { name: "Players marked", path: `${markedPlayers().listed.path}&cat=PRA&stat=PRA` })).toEqual([]);
  const marked = page.locator("[data-players-column] [data-column-player]:has([data-injury-mark])").filter({ visible: true }).first();
  await expect(marked.locator("[data-column-odds]")).toContainText("PRA");
  expect(await misfits(rows.filter({ visible: true }), true)).toEqual([]);
  const fit = () => marked.evaluate((li) => {
    const box = (selector: string, root: Element = li) => root.querySelector(selector)!.getBoundingClientRect();
    const [mark, slot, odds, link] = [box("[data-injury-mark]"), box("[data-injury-slot]"), box("[data-column-odds]"), box("a")];
    const plain = box("[data-column-odds]", li.parentElement!.querySelector("[data-column-player]:not(:has([data-injury-mark]))")!);
    const text = li.querySelector("[data-injury-slot]")!.previousElementSibling!.getBoundingClientRect();
    return {
      onSlot: Math.abs(mark.left - slot.left) < 1 && Math.abs(mark.top - slot.top) < 1,
      clear: mark.bottom <= odds.top && text.right <= mark.left + 0.5 && mark.right <= link.right,
      sameWidth: Math.abs(odds.width - plain.width) < 1,
    };
  });
  await expect.poll(fit).toEqual({ onSlot: true, clear: true, sameWidth: true });
});

/** The rows whose line or prices spill or overlap, once the first, or the first with an injury mark, holds the longest the saved props hold. */
const misfits = (rows: Locator, marked: boolean) =>
  rows.evaluateAll((all, onMarked) => {
    const widest = (onMarked ? all.find((row) => row.closest("li")!.querySelector("[data-injury-mark]")) : all[0])!;
    widest.querySelector("[data-odds-line]")!.textContent = "55.5 PRA";
    widest.querySelector("[data-odds-book] [aria-hidden]")!.textContent = "MGM";
    for (const side of widest.querySelectorAll("[data-odds]")) side.lastElementChild!.textContent = "-1450";
    return all.flatMap((row) => {
      const box = row.getBoundingClientRect();
      const link = row.closest("a")!.getBoundingClientRect();
      const parts = [...row.querySelectorAll("[data-odds-book], [data-odds-line], [data-odds]")].map((part) => part.getBoundingClientRect());
      const out = parts.some((part) => part.left < box.left - 0.5 || part.right > box.right + 0.5) || box.right > link.right;
      const [, line, over] = parts;
      const overlap = line!.right > over!.left && line!.bottom > over!.top;
      return out || overlap ? [row.textContent] : [];
    });
  }, marked);
