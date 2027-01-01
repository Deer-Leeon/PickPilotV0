import type { Locator } from "@playwright/test";
import { expect, test, waitForHydrated } from "./phoneTest";
import { openCase } from "./audit";
import type { PhoneCase } from "./cases";
import { injuriesMatchup, PINNED_FINAL, projectedMatchup, questionableMatchup, unpostedMatchup, upcomingMatchupPath } from "./savedMatchups";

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
/** A scheduled game with no placed five. The court stays empty. Scoring share still draws from the club's boxes. */
const UNPOSTED = unpostedMatchup();
/** A scheduled game whose saved five is still projected, so the court names it as expected. */
const PROJECTED_GAME = projectedMatchup("court");
const PROJECTED: PhoneCase = { name: "Matchup expected court", path: PROJECTED_GAME.path };
const SHARE: PhoneCase = { name: "Matchup unposted share", path: unpostedMatchup("share").path };
const COURT: PhoneCase = { name: "Matchup court", path: projectedMatchup("court").path };
const EMPTY_COURT: PhoneCase = { name: "Matchup empty court", path: unpostedMatchup("court").path };
const SCHEDULED_SHARE: PhoneCase = { name: "Matchup scoring share", path: projectedMatchup("share").path };
/** A scheduled game still shows the saved injury report. */
const INJURY_GAME = injuriesMatchup();
const INJURIES: PhoneCase = { name: "Matchup injuries report", path: INJURY_GAME.path };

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

test("a final Matchup opens Post-game and leaves the court off", async ({ page }) => {
  expect(await openCase(page, { name: "Matchup", path: PINNED_FINAL.path })).toEqual([]);
  await expect(page.getByRole("tab", { name: "Post-game" })).toBeVisible();
  await expect(page.locator("[data-matchup-court]")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Game" })).toBeVisible();
});

test("each injury report shows its three players with the most minutes and folds the rest", async ({ page }) => {
  expect(await openCase(page, INJURIES)).toEqual([]);
  const card = (club: string) => page.locator("div.rounded-lg.bg-card", { has: page.getByText(club, { exact: true }) });
  const minutes = async (rows: Locator) =>
    (await rows.allInnerTexts()).map((text) => Number(/(\d+(?:\.\d+)?) min/.exec(text)?.[1] ?? Number.NEGATIVE_INFINITY));

  const folded = INJURY_GAME.awayCount > 3 ? { name: INJURY_GAME.awayName, count: INJURY_GAME.awayCount } : { name: INJURY_GAME.homeName, count: INJURY_GAME.homeCount };
  const short = INJURY_GAME.awayCount > 3 ? { name: INJURY_GAME.homeName, count: INJURY_GAME.homeCount } : { name: INJURY_GAME.awayName, count: INJURY_GAME.awayCount };

  const foldedCard = card(folded.name);
  const rows = foldedCard.locator("ul > li");
  await expect(rows).toHaveCount(3);
  const more = foldedCard.getByRole("button", { name: `Show ${folded.count - 3} more` });
  await expect(more).toHaveAttribute("aria-expanded", "false");
  const top = await minutes(rows);
  await more.click();
  await expect(rows).toHaveCount(folded.count);
  await expect(foldedCard.getByRole("button", { name: "Show fewer" })).toHaveAttribute("aria-expanded", "true");
  const all = await minutes(rows);
  expect(all.slice(0, 3)).toEqual(top);
  expect(Math.min(...top)).toBeGreaterThanOrEqual(Math.max(...all.slice(3)));

  const shortCard = card(short.name);
  await expect(shortCard.locator("ul > li")).toHaveCount(short.count);
  await expect(shortCard.getByRole("button", { name: /Show/ })).toHaveCount(0);
});

test("a scheduled game with a posted five draws both starting fives", async ({ page }) => {
  expect(await openCase(page, COURT)).toEqual([]);
  await expect(page.locator("[data-matchup-court]")).toBeVisible();
  const duels = page.getByRole("list", { name: "Starting duels" });
  await expect(duels).toBeVisible();
  await expect(duels.locator("[data-duel]")).toHaveCount(5);
  await expect(page.getByText("The court appears once both teams are posted.")).toHaveCount(0);
});

test("an unposted five still names each team's scoring share", async ({ page }) => {
  expect(await openCase(page, SHARE)).toEqual([]);
  for (const abbr of [UNPOSTED.away, UNPOSTED.home]) {
    await expect(page.getByText(`${abbr} has no games in this sample.`)).toHaveCount(0);
  }
  await expect(page.getByText("The rest").filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByText(/\d+%/).filter({ visible: true }).first()).toBeVisible();
});

test("a scheduled game names each team's scoring share", async ({ page }) => {
  expect(await openCase(page, SCHEDULED_SHARE)).toEqual([]);
  const game = projectedMatchup("share");
  await expect(page.getByText(`${game.away} has no games in this sample.`)).toHaveCount(0);
  await expect(page.getByText(`${game.home} has no games in this sample.`)).toHaveCount(0);
  await expect(page.getByText(/\d+%/).filter({ visible: true }).first()).toBeVisible();
});

/** A scheduled game with a projected five, so Pre-game still draws the duels. */
const DUELS_GAME = projectedMatchup("lineups");
const DUELS: PhoneCase = { name: "Matchup duels", path: DUELS_GAME.path };
const EXPECTED_DUELS: PhoneCase = { name: "Matchup expected duels", path: projectedMatchup("lineups").path };
const QUESTIONABLE_GAME = questionableMatchup();
const QUESTIONABLE: PhoneCase = { name: "Matchup questionable starter", path: QUESTIONABLE_GAME.path };

test("the duels name the lineup and keep every surname whole", async ({ page }) => {
  expect(await openCase(page, DUELS)).toEqual([]);
  const duels = page.locator("[data-duels]").filter({ visible: true });
  await expect(duels.getByText("Expected starters", { exact: true })).toBeVisible();
  await expect(duels.getByText("Not locked in", { exact: true })).toBeVisible();
  const split = await duels.evaluate((el) =>
    [...el.querySelectorAll<HTMLElement>("span.break-words")]
      .filter((name) => {
        const range = document.createRange();
        range.selectNodeContents(name);
        const lines = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
        // A name may take one line per word, and Karl-Anthony may break at its hyphen.
        return lines > (name.textContent ?? "").trim().split(/[\s-]+/).length;
      })
      .map((name) => name.textContent),
  );
  expect(split).toEqual([]);
});

test("each starter carries his status from tonight's injury report", async ({ page }) => {
  // A scheduled game whose report lists exactly one starter as questionable.
  expect(await openCase(page, QUESTIONABLE)).toEqual([]);
  const duels = page.locator("[data-duels]").filter({ visible: true });
  const questionable = duels.getByText("Questionable", { exact: true });
  await expect(questionable).toHaveCount(1);
  await expect(duels.locator("a", { has: page.getByText("Questionable", { exact: true }) })).toContainText(QUESTIONABLE_GAME.playerName.split(" ").at(-1)!);
  await expect(duels.getByText("Active", { exact: true })).toHaveCount(QUESTIONABLE_GAME.activeCount);
  for (const status of QUESTIONABLE_GAME.otherStatuses) {
    await expect(duels.getByText(status, { exact: true })).toHaveCount(QUESTIONABLE_GAME.otherStatuses.filter((word) => word === status).length);
  }
  const cut = await duels.evaluate((el) => [...el.querySelectorAll<HTMLElement>("span.font-mono")].filter((tag) => tag.getBoundingClientRect().right > el.getBoundingClientRect().right + 1).length);
  expect(cut).toBe(0);
});

test("a final Matchup leaves the lineup duels off", async ({ page }) => {
  expect(await openCase(page, { name: "Matchup", path: PINNED_FINAL.path })).toEqual([]);
  await expect(page.locator("[data-duels]")).toHaveCount(0);
});

const BENCH_GAME = projectedMatchup("bench");
const BENCH: PhoneCase = { name: "Matchup bench", path: BENCH_GAME.path };

test("each club's bench shows a ring, bench points and two bars, whole, in either sample", async ({ page }) => {
  for (const [path, games] of [
    [BENCH.path, /^'26-'27 · \d+ games$/],
    [`${BENCH.path}&bench=l10`, /^L10 · 10 games$/],
  ] as const) {
    expect(await openCase(page, { ...BENCH, path })).toEqual([]);
    for (const abbr of [BENCH_GAME.away, BENCH_GAME.home]) {
      const club = page.locator(`[data-bench-club="${abbr}"]`).filter({ visible: true });
      await expect(club).toHaveCount(1);
      await expect(club.getByRole("img", { name: /starters play \d+% of the minutes/ })).toBeVisible();
      await expect(club.locator("[data-bench-points]")).toHaveText(/^\d+\.\d$/);
      await expect(club.locator("[data-bench-bar]")).toHaveCount(2);
      await expect(club.getByText(games)).toBeVisible();
      const cut = await club.evaluate((el) => [...el.querySelectorAll<HTMLElement>("*")].filter((child) => child.getBoundingClientRect().right > el.getBoundingClientRect().right + 1).length);
      expect(cut).toBe(0);
    }
  }
});

test("an expected lineup says so above the duels", async ({ page }) => {
  expect(await openCase(page, EXPECTED_DUELS)).toEqual([]);
  const duels = page.locator("[data-duels]").filter({ visible: true });
  for (const words of ["Expected starters", "Not locked in"]) {
    const notice = duels.getByText(words, { exact: true });
    await expect(notice).toBeVisible();
    expect(await notice.evaluate((el) => el.scrollWidth > el.clientWidth + 1)).toBe(false);
  }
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
  await page.goto(MAP_VIEW.path, { waitUntil: "domcontentloaded" });
  await waitForHydrated(page);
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

test("recent form stays folded until opened, then Last 5 Games drops the days off", async ({ page }) => {
  expect(await openCase(page, { name: "Matchup win and health", path: `${projectedMatchup().path}&section=odds` })).toEqual([]);
  const form = page.locator("[data-odds-form]").filter({ visible: true }).first();
  await expect(form).toBeVisible();
  await expect(form).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("radio", { name: "Last 8 Days" }).filter({ visible: true })).toHaveCount(0);
  await form.click();
  await expect(form).toHaveAttribute("aria-expanded", "true");
  const eight = page.getByRole("radio", { name: "Last 8 Days" }).filter({ visible: true }).first();
  const five = page.getByRole("radio", { name: "Last 5 Games" }).filter({ visible: true }).first();
  await expect(eight).toBeVisible();
  await expect(five).toBeVisible();
  const opened = form.locator("xpath=..");
  await expect(opened.locator("ol li")).toHaveCount(8);
  await five.click();
  const rows = opened.locator("ol li");
  await expect(rows).toHaveCount(5);
  await expect(opened.getByText("no game")).toHaveCount(0);
  for (const row of await rows.all()) {
    await expect(row.getByText(/^[WL]$/)).toBeVisible();
  }
});

test("a standings row opens that club's next game", async ({ page }) => {
  expect(await openCase(page, { name: "Matchup standings", path: `${PINNED_FINAL.path}`, click: '[data-panel-trigger="standOuts"]', then: 'input[data-panel-pick][value="standings"]' })).toEqual([]);
  const row = page.getByRole("link", { name: "Boston Celtics next game" }).filter({ visible: true });
  await expect(row).toBeVisible();
  const box = await row.evaluate((el) => {
    const row = el.closest("tr");
    const rect = (row ?? el).getBoundingClientRect();
    return { height: rect.height };
  });
  expect(box.height).toBeGreaterThanOrEqual(44);
  const next = upcomingMatchupPath("BOS");
  await expect(row).toHaveAttribute("href", next);
  await row.click();
  await expect(page).toHaveURL((url) => `${url.pathname}${url.search}` === next);
  await expect(page.getByRole("heading", { name: /Celtics|Boston/ }).or(page.getByText("BOS")).first()).toBeVisible();
});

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
    // A yes or no has only its name, and a milestone reads "2+ 1Q REB".
    expect(line).toMatch(/^(?:(?:Over|Under) \d+(?:\.\d+)? \S|\d+\+ \S|(?:Double|Triple)-double$)/);
    expect(price).toMatch(/^[+-]?\d+$/);
  }
});
