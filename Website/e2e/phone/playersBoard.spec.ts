import { openCase } from "./audit";
import { expect, test, waitForHydrated, type Page } from "./phoneTest";

/** The Players board: the table, its filters and search, the column beside it, and the way back from a chart. */
const BOARD = "/nba/studio/players?date=2026-12-08";
const BUSY = "/nba/studio/players?date=2026-12-10";
const sheet = (page: Page) => page.locator('[role="dialog"]');
const menu = (page: Page, name: "games" | "stats" | "sample" | "sort") => page.locator(`[data-board-menu="${name}"] > button`);
const choice = (page: Page, value: string) => page.locator(`[data-choice="${value}"]`).filter({ visible: true });
const rows = (page: Page) => page.locator("[data-board-rows] li");
const field = (page: Page) => page.locator('[role="search"][aria-label="Players"]').getByRole("combobox", { name: "Search players and games" });
const columnField = (page: Page) => page.locator("[data-players-column]").getByRole("combobox", { name: "Search players and games" });
const count = (page: Page) => page.locator("[data-board-count]");
const heading = (page: Page) => page.locator("[data-page-scroller] h2").filter({ visible: true }).first();
const scroller = (page: Page) => page.locator("[data-page-scroller]").first();

async function open(page: Page, path: string) {
  expect(await openCase(page, { name: "Players board", path })).toEqual([]);
  await expect(rows(page).first()).toBeVisible();
}

/** The opponents the board's rows name. */
async function opponents(page: Page): Promise<string[]> {
  const texts = await rows(page).allInnerTexts();
  return [...new Set(texts.map((text) => /(?:@|vs) (\w+)/.exec(text)?.[1] ?? text))].sort();
}

test("the board keeps the column and takes several games", async ({ page }) => {
  await open(page, BUSY);
  await expect(page.locator("[data-players-column]")).toBeHidden();
  await expect(page.getByRole("button", { name: "Choose a player" })).toBeVisible();
  await menu(page, "games").click();
  await choice(page, "chi-orl").click();
  await expect(page).toHaveURL(/games=chi-orl/);
  await expect.poll(() => opponents(page)).toEqual(["CHI", "ORL"]);
  await choice(page, "por-dal").click();
  await expect(page).toHaveURL(/games=.*(chi-orl.*por-dal|por-dal.*chi-orl)/);
  await expect.poll(() => opponents(page)).toEqual(["CHI", "DAL", "ORL", "POR"]);
  await sheet(page).getByRole("button", { name: "Done" }).click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(menu(page, "games")).toContainText("2 games");

  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page).not.toHaveURL(/games=/);
});

test("several stats list one row per prop", async ({ page }) => {
  await open(page, BOARD);
  const before = await count(page).innerText();
  await menu(page, "stats").click();
  await choice(page, "AST").click();
  await expect(page).toHaveURL(/cats=PTS(%2C|,)AST/);
  await expect(count(page)).not.toHaveText(before);
  await expect(rows(page).filter({ hasText: "Jayson Tatum" })).toHaveCount(2);

  await sheet(page).getByRole("button", { name: "Only Rebounds" }).click();
  await expect(page).toHaveURL(/cats=REB/);
  await expect(rows(page).first()).toContainText("REB");
  await sheet(page).getByRole("button", { name: "Select all" }).click();
  await expect(page).toHaveURL(/PRA/);
  await sheet(page).getByRole("button", { name: "Reset" }).click();
  await expect(page).not.toHaveURL(/cats=/);
  await sheet(page).getByRole("button", { name: "Done" }).click();
  await expect(count(page)).toHaveText(before);
});

test("sample and sort change the rows, and a row opens on both", async ({ page }) => {
  await open(page, `${BOARD}&games=bos-atl`);
  await menu(page, "sample").click();
  await choice(page, "l15").click();
  await expect(page).toHaveURL(/sample=l15/);
  await expect(sheet(page)).toHaveCount(0);
  await expect(rows(page).filter({ hasText: "Jayson Tatum" })).toContainText(/\/1[1-5]/);

  await menu(page, "sort").click();
  await choice(page, "hitRate").click();
  await expect(page).toHaveURL(/sort=hitRate/);
  await expect(sheet(page)).toHaveCount(0);
  const rates = (await rows(page).allInnerTexts()).map((text) => Number(/(\d+)%/.exec(text)?.[1] ?? -1));
  expect(rates).toEqual([...rates].sort((a, b) => b - a));

  await rows(page).first().locator("a").click();
  await expect(page).toHaveURL(/player=/);
  await expect(page).toHaveURL(/filters=n(%3A|:)15/);
  await page.getByRole("link", { name: "All players" }).click();
  await expect(page).not.toHaveURL(/player=/);
  await expect(page).toHaveURL(/games=bos-atl/);
  await expect(page).toHaveURL(/sample=l15/);
  await expect(page).toHaveURL(/sort=hitRate/);
});

test("search filters the table and survives a visit to a chart", async ({ page }) => {
  await open(page, BOARD);
  await field(page).fill("tatun assists l5");
  await expect(page).toHaveURL(/find=tatun/);
  await expect(page.getByRole("button", { name: "Remove Last 5" })).toBeVisible();
  await expect(rows(page).first()).toContainText("Jayson Tatum");
  await expect(rows(page).first()).toContainText("AST");
  await expect(page.getByRole("region", { name: "Top performers" })).toHaveCount(0);

  await field(page).press("Enter");
  await expect(field(page)).not.toBeFocused();
  await rows(page).first().locator("a").click();
  await expect(page).toHaveURL(/player=jayson-tatum/);
  await expect(page).toHaveURL(/stat=AST/);
  await expect(page).toHaveURL(/window=l5/);
  await expect(heading(page)).toHaveText("Jayson Tatum");
  await page.goBack();
  await expect(field(page)).toHaveValue("tatun assists l5");

  await field(page).fill("spurs vs grizzlies");
  await expect(page).toHaveURL(/find=spurs/);
  await page.locator("[data-board-strip] [data-search-hit]").first().click();
  await expect(page).toHaveURL(/games=sas-mem/);
  await expect(page).not.toHaveURL(/find=/);

  await field(page).fill("zzzzzzzz");
  await expect(page.getByText("No matching players or games")).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "Reset filters" }).click();
  await expect(page).not.toHaveURL(/find=|games=/);
  await expect(rows(page).first()).toBeVisible();
});

test("a player on another night is offered above the table", async ({ page }) => {
  await open(page, BOARD);
  await field(page).fill("jokic");
  const hit = page.locator("[data-board-strip] [data-search-hit]").first();
  await expect(hit).toContainText("Nikola Jokic", { timeout: 15_000 });
  await hit.click();
  await expect(page).toHaveURL(/player=nikola-jokic/);
  await expect(page).not.toHaveURL(/find=/);
  await expect(heading(page)).toHaveText("Nikola Jokic");
});

test("more rows load on scroll and Back returns to the same place", async ({ page }) => {
  await open(page, `${BUSY}&cats=PTS,AST,REB`);
  await expect(rows(page)).toHaveCount(60);
  await scroller(page).evaluate((element) => element.scrollTo({ top: element.scrollHeight }));
  await expect.poll(() => rows(page).count()).toBeGreaterThan(60);
  const row = rows(page).nth(70).locator("a");
  await row.evaluate((element) => element.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(300);
  const top = await scroller(page).evaluate((element) => element.scrollTop);
  await row.click();
  await expect(page).toHaveURL(/player=/);
  await expect(rows(page)).toHaveCount(0);
  await expect.poll(() => scroller(page).evaluate((element) => element.scrollTop)).toBe(0);
  await page.goBack();
  await expect.poll(async () => Math.abs((await scroller(page).evaluate((element) => element.scrollTop)) - top)).toBeLessThan(5);
});

test("on a desktop the headings sort and the keyboard walks the results", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${BOARD}&game=bos-atl`, { waitUntil: "domcontentloaded" });
  await waitForHydrated(page);
  await expect(menu(page, "games")).toContainText("BOS @ ATL");
  await expect(page.locator("[data-players-column]")).toBeVisible();
  await expect(page.locator('[data-players-column] [data-column-game="bos-atl"] [data-column-tile] a')).toHaveAttribute("aria-expanded", "true");
  await expect(rows(page).first()).toBeVisible();
  await expect
    .poll(async () =>
      rows(page)
        .first()
        .locator("a")
        .evaluate((link) => {
          const tracks = getComputedStyle(link).gridTemplateColumns;
          let depth = 0;
          let columns = tracks.trim() ? 1 : 0;
          for (const char of tracks) {
            if (char === "(") depth += 1;
            else if (char === ")") depth -= 1;
            else if (char === " " && depth === 0) columns += 1;
          }
          return { columns, cut: link.scrollWidth > link.clientWidth + 1 };
        }),
    )
    .toEqual({ columns: 6, cut: false });

  const rate = page.locator('[data-board-sort="hitRate"]');
  await expect(async () => {
    if (!(await rate.getAttribute("data-direction"))) await rate.click();
    await expect(page).toHaveURL(/sort=hitRate/, { timeout: 1000 });
  }).toPass();
  await rate.click();
  await expect(page).toHaveURL(/sort=hitRate-asc/);
  await rate.click();
  await expect(page).not.toHaveURL(/sort=/);

  await expect(async () => {
    await page.keyboard.press("/");
    await expect(columnField(page)).toBeFocused({ timeout: 500 });
  }).toPass();
  await field(page).focus();
  await field(page).fill("celtics");
  await expect(rows(page).first().locator("a")).toHaveAttribute("aria-selected", "true");
  await field(page).press("ArrowUp");
  await expect(page.locator("[data-board-strip] [data-search-hit]").last()).toHaveAttribute("aria-selected", "true");
  await field(page).press("ArrowDown");
  await expect(rows(page).first().locator("a")).toHaveAttribute("aria-selected", "true");
  await field(page).press("Escape");
  await expect(field(page)).toHaveValue("");

  await field(page).fill("tatum");
  await expect(rows(page).first()).toContainText("Jayson Tatum");
  await field(page).press("Enter");
  await expect(page).toHaveURL(/player=jayson-tatum/);
  await expect(page).toHaveURL(/games=bos-atl/);
  await expect(page.locator("[data-players-column]")).toBeVisible();
});
