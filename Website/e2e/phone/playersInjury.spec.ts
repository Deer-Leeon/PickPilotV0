import type { Locator } from "@playwright/test";
import { openCase } from "./audit";
import { expect, test, waitForHydrated, type Page } from "./phoneTest";
import { markedPlayers } from "./savedMatchups";

/** The injury mark beside questionable, doubtful and ruled-out players on Players. */
const { listed, added, out, idle, reported } = markedPlayers();
const MARK = "[data-injury-mark]";
const FOLD = "button:has([data-injury-count])";

const seen = (page: Page, selector: string) => page.locator(selector).filter({ visible: true });
const headMark = (page: Page) => seen(page, `header ${MARK}`);
const columnRow = (page: Page, name: string) => seen(page, `[data-column-player]:has(a[aria-label="Show ${name}"])`);
const boardRow = (page: Page, name: string) => page.locator(`[data-board-rows] li:has(a[aria-label^="Research ${name}"])`).first();
const heading = (page: Page) => seen(page, "[data-page-scroller] h2").first();
const sheet = (page: Page) => page.getByRole("dialog", { name: "Games and players" });
const field = (page: Page) => seen(page, "[data-column-search]");
const clubFold = (page: Page, club: string) => seen(page, `section[aria-label$="${club}"] ${FOLD}`);

/** The colour a mark is drawn in, and the colour a theme token stands for. */
const colours = (mark: Locator, token: string) =>
  mark.evaluate((el, name) => {
    const probe = document.createElement("span");
    probe.className = name;
    el.parentElement!.append(probe);
    const expected = getComputedStyle(probe).color;
    probe.remove();
    return { drawn: getComputedStyle(el).color, expected };
  }, token);

async function spoken(mark: Locator): Promise<string> {
  const label = (await mark.getAttribute("aria-label")) ?? "";
  expect(label).toMatch(/^(Questionable|Doubtful|Out)/);
  return label;
}

const bubble = (page: Page, label: string) => page.getByRole("dialog", { name: label, exact: true });

async function open(page: Page, path: string, column = false) {
  expect(await openCase(page, { name: "Players injury", path, ...(column ? { open: "Change player" } : {}) })).toEqual([]);
  // Safari's test build can leave the list's scrollbar over the right edge after a scroll, where it takes the tap.
  if (column) await page.addStyleTag({ content: '[role="dialog"] .overflow-y-auto { scrollbar-width: none; } [role="dialog"] .overflow-y-auto::-webkit-scrollbar { display: none; }' });
}

async function desktop(page: Page, path: string) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(path, { waitUntil: "domcontentloaded" });
  await waitForHydrated(page);
  await expect(page.locator("html")).toHaveAttribute("data-panel", /.+/);
}

/** Whether the corners of a 44px square around the mark still answer as the mark. */
const thumbSized = (mark: Locator) =>
  mark.evaluate((el) => {
    el.scrollIntoView({ block: "center" });
    const box = el.getBoundingClientRect();
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
    // The part past the screen's edge cannot be tapped anyway.
    const across = (at: number) => Math.min(Math.max(at, 0), window.innerWidth - 1);
    return [-21, 21].every((dx) => [-21, 21].every((dy) => el.contains(document.elementFromPoint(across(x + dx), y + dy))));
  });

/** Whether a row's mark lies on the room its link left. */
const onSlot = (row: Locator) =>
  row.evaluate((li) => {
    const [mark, slot] = ["[data-injury-mark]", "[data-injury-slot]"].map((selector) => li.querySelector(selector)!.getBoundingClientRect());
    return Math.abs(mark!.left - slot!.left) < 1 && Math.abs(mark!.top - slot!.top) < 1;
  });

test("a tap on the header's mark opens its bubble and a second closes it", async ({ page }) => {
  await open(page, listed.path);
  const mark = headMark(page);
  await expect(mark).toHaveText(listed.status);
  await expect(heading(page)).toHaveText(listed.name);
  const hint = bubble(page, await spoken(mark));
  await expect.poll(() => thumbSized(mark)).toBe(true);

  await mark.tap();
  await expect(hint).toContainText(listed.status);
  await expect(mark).toHaveAttribute("aria-expanded", "true");
  await mark.tap();
  await expect(hint).toHaveCount(0);

  await mark.tap();
  await expect(hint).toBeVisible();
  await heading(page).tap();
  await expect(hint).toHaveCount(0);
});

test("a tap on a column row's mark explains it without opening the player", async ({ page }) => {
  await open(page, listed.teammate, true);
  await expect(headMark(page)).toHaveCount(0);
  const row = columnRow(page, listed.name);
  const mark = row.locator(MARK);
  const label = await spoken(mark);
  const hint = bubble(page, label);
  await expect(row.locator("a")).toHaveAccessibleDescription(new RegExp(`^${listed.status}`));
  await expect.poll(() => thumbSized(mark)).toBe(true);
  expect(await onSlot(row)).toBe(true);
  const before = page.url();

  await mark.tap();
  await expect(hint).toBeVisible();
  expect(page.url()).toBe(before);
  // Escape closes the bubble and leaves the sheet.
  await page.keyboard.press("Escape");
  await expect(hint).toHaveCount(0);
  await expect(sheet(page)).toBeVisible();

  await row.locator("a").tap();
  await expect(sheet(page)).toHaveCount(0);
  await expect(heading(page)).toHaveText(listed.name);
});

test("a tap on a board row's mark explains it without opening the player", async ({ page }) => {
  await open(page, listed.board);
  const row = boardRow(page, listed.name);
  const mark = row.locator(MARK);
  const label = await spoken(mark);
  // It ends where the name's column ends.
  const off = await row.evaluate((li) => li.querySelector("[data-injury-mark]")!.getBoundingClientRect().right - li.querySelector("a")!.children[1]!.getBoundingClientRect().right);
  expect(Math.abs(off)).toBeLessThan(1);
  await expect(row.locator("a")).toHaveAccessibleDescription(label);
  await expect.poll(() => thumbSized(mark)).toBe(true);

  await mark.tap();
  await expect(bubble(page, label)).toBeVisible();
  await expect(page).not.toHaveURL(/player=/);
  await mark.tap();
  await expect(bubble(page, label)).toHaveCount(0);
});

test("a marked player the lineup left out waits in the folded group", async ({ page }) => {
  await open(page, added.board);
  const fold = seen(page, FOLD);
  await fold.scrollIntoViewIfNeeded();
  await expect(fold).toHaveAccessibleName(/without (a line|lines).*\d+ (questionable|doubtful)/);
  await fold.tap();
  await expect(boardRow(page, added.name).locator(MARK)).toBeVisible();

  await open(page, added.teammate, true);
  await expect(columnRow(page, added.name)).toHaveCount(0);
  await clubFold(page, added.club).tap();
  const row = columnRow(page, added.name);
  await expect(row.locator(MARK)).toBeVisible();
  await row.locator("a").tap();
  await expect(heading(page)).toHaveText(added.name);
  await expect(headMark(page)).toHaveText(added.status);
  if (added.onlyPrior) {
    const samples = page.getByRole("radiogroup", { name: "Sample window" });
    await expect(samples.locator('[data-window="prior"]')).toBeChecked({ timeout: 15_000 });
    await expect(page).not.toHaveURL(/window=/);
  }
});

test("a search result's mark answers a tap", async ({ page }) => {
  await open(page, `${listed.teammate}&q=${encodeURIComponent(listed.name)}`, true);
  const row = seen(page, `li:has(> [data-search-hit]):has(${MARK})`).first();
  const mark = row.locator(MARK);
  const label = await spoken(mark);
  await expect(row.locator("a")).toHaveAccessibleDescription(label);
  await expect.poll(() => thumbSized(mark)).toBe(true);
  expect(await onSlot(row)).toBe(true);
  await mark.tap();
  await expect(bubble(page, label)).toBeVisible();
  await expect(sheet(page)).toBeVisible();
});

test("on a desktop the mark answers hover, focus and Escape", async ({ page, browserName }) => {
  await desktop(page, listed.path);
  const row = columnRow(page, listed.name);
  const mark = row.locator(MARK);
  const hint = bubble(page, await spoken(mark));
  await expect(async () => {
    await page.mouse.move(640, 20);
    await mark.hover();
    await expect(hint).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.mouse.move(640, 20);
  await expect(hint).toHaveCount(0);

  const head = headMark(page);
  await head.focus();
  // Safari on a Mac reaches buttons with Option+Tab.
  const tab = browserName === "webkit" ? "Alt+Tab" : "Tab";
  await page.keyboard.press(`Shift+${tab}`);
  await page.keyboard.press(tab);
  await expect(head).toBeFocused();
  await expect(hint).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(hint).toHaveCount(0);
  await expect(head).toBeFocused();
});

test("on a desktop the arrow keys open a result's mark and Escape closes it first", async ({ page }) => {
  await desktop(page, listed.teammate);
  const search = field(page);
  await expect(async () => {
    await search.fill("");
    await search.fill(listed.name);
    await expect(seen(page, `[data-column-results] ${MARK}`).first()).toBeVisible({ timeout: 2000 });
  }).toPass();
  const mark = seen(page, `[data-column-results] ${MARK}`).first();
  const hint = bubble(page, await spoken(mark));
  // Typing alone opens nothing.
  await expect(hint).toHaveCount(0);
  for (let step = 0; step < 20 && (await mark.getAttribute("data-open")) === null; step++) await search.press("ArrowDown");
  await expect(hint).toBeVisible();
  await expect(search).toBeFocused();
  await search.press("Escape");
  await expect(hint).toHaveCount(0);
  await expect(search).toHaveValue(listed.name);
  await search.press("Escape");
  await expect(search).toHaveValue("");
});

test("every player the report marks is in the column with his mark", async ({ page }) => {
  await open(page, out.teammate, true);
  const folds = seen(page, FOLD);
  await expect(folds.first()).toBeVisible();
  await expect(folds.first()).toHaveAccessibleName(/\d+ out/);
  for (let left = await folds.count(); left > 0; left--) await folds.first().tap();
  for (const { name, status } of reported) await expect(columnRow(page, name).locator(MARK)).toHaveAttribute("data-injury-mark", status);
  await expect(seen(page, `[data-column-player] ${MARK}`)).toHaveCount(reported.length);

  const row = columnRow(page, out.name);
  const mark = row.locator(MARK);
  const { drawn, expected } = await colours(mark, "text-bad-fg");
  expect(drawn).toBe(expected);
  expect(drawn).not.toBe((await colours(mark, "text-warn-fg")).expected);
  await expect(row).not.toContainText("· Out");
  await expect(row.locator("a")).toHaveAccessibleDescription(/^Out/);
  await expect.poll(() => thumbSized(mark)).toBe(true);
  expect(await onSlot(row)).toBe(true);
  const hint = bubble(page, await spoken(mark));
  await mark.tap();
  await expect(hint).toContainText("Out");
  await expect(sheet(page)).toBeVisible();
});

test("a player ruled out is marked in the header, on the board and in search", async ({ page }) => {
  await open(page, out.board);
  await seen(page, FOLD).tap();
  const row = boardRow(page, out.name);
  await expect(row.locator(MARK)).toHaveAttribute("data-injury-mark", "OUT");
  await expect(row).not.toContainText("· Out");
  await row.locator("a").tap();
  await expect(heading(page)).toHaveText(out.name);
  await expect(headMark(page)).toHaveText("Out");
  // The status is written once, inside the mark.
  await expect(headMark(page).locator("..")).toHaveText(/^[^·]*· Out$/);

  await open(page, `${out.teammate}&q=${encodeURIComponent(out.name)}`, true);
  const hit = seen(page, `li:has(> [data-search-hit]):has([data-injury-mark="OUT"])`).first();
  await expect(hit).toContainText(out.name);
  await expect(hit.locator("a")).toHaveAccessibleDescription(/^Out/);
});

test("a player ruled out with no games keeps his mark over the empty state", async ({ page }) => {
  await open(page, `${idle.path}&tab=log`);
  await expect(heading(page)).toHaveText(idle.name);
  await expect(headMark(page)).toHaveText("Out");
  await expect(page.getByText("No games to chart")).toBeVisible();
  await expect(page.getByText("No game log")).toBeVisible();

  await open(page, idle.path, true);
  const row = columnRow(page, idle.name);
  const mark = row.locator(MARK);
  await expect.poll(() => thumbSized(mark)).toBe(true);
  expect(await onSlot(row)).toBe(true);
});
