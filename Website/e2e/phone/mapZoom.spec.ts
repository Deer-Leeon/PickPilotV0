import { expect, test, waitForHydrated, type Page } from "./phoneTest";

/**
 * The map on a phone: one tap on a flight chooses its game, and a pinch, a
 * drag or the zoom buttons zoom in, with the states, flights and arenas
 * growing together.
 */
/** Dec 10 is the saved night that still has Utah at the Lakers. Tonight is a later slate. */
const MAP_VIEW = "/nba/studio/map?date=2026-12-10&view=map";
const card = (page: Page) => page.getByRole("article", { name: "Chosen game" }).filter({ visible: true });
/** Next can leave the streamed copy in a hidden placeholder until hydration finishes. */
const mapSvg = (page: Page) => page.locator('svg[aria-label*="on a map"]').filter({ visible: true });
const zoomGroup = (page: Page) => mapSvg(page).locator(":scope > g[transform]");

async function open(page: Page) {
  await page.goto(MAP_VIEW, { waitUntil: "domcontentloaded" });
  await expect(card(page)).toHaveCount(1);
  await expect(mapSvg(page)).toHaveCount(1);
  await waitForHydrated(page);
}

/** The curved flight, not the state or the arena that share its name. */
function flight(page: Page, name: string) {
  return mapSvg(page).locator(`a[role="button"][aria-label="${name}"]`).filter({ has: page.locator('path[stroke="transparent"]') });
}

/** A spot on a flight's line, nearest its middle, where no other flight or arena lies on top: where a finger would tap it. */
function flightSpot(page: Page, name: string) {
  return flight(page, name).evaluate((group) => {
    const line = group.querySelector("path")!;
    const length = line.getTotalLength();
    for (const share of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8]) {
      const point = line.getPointAtLength(length * share);
      const screen = new DOMPoint(point.x, point.y).matrixTransform(line.getScreenCTM()!);
      if (document.elementFromPoint(screen.x, screen.y)?.closest('a[role="button"]') === group) return { x: screen.x, y: screen.y };
    }
    throw new Error("Every spot on the flight is under something else");
  });
}

async function scale(page: Page) {
  const transform = (await zoomGroup(page).getAttribute("transform")) ?? "";
  return Number(/scale\(([\d.]+)\)/.exec(transform)?.[1]);
}

test("one tap on a flight chooses its game", async ({ page }) => {
  await open(page);
  await card(page).getByRole("button", { name: "Close the game card" }).click();
  await expect(card(page)).toHaveCount(0);
  const { x, y } = await flightSpot(page, "UTA at LAL");
  await page.touchscreen.tap(x, y);
  await expect(card(page)).toContainText("Los Angeles Lakers");
  await expect(flight(page, "UTA at LAL")).toHaveAttribute("aria-pressed", "true");
});

/** Dec 10 is a quiet college night: three games, each with both campuses. */
const COLLEGE_MAP_VIEW = "/cbb/studio/map?date=2026-12-10&view=map";

test("one tap on a college flight chooses its game", async ({ page }) => {
  await page.goto(COLLEGE_MAP_VIEW, { waitUntil: "domcontentloaded" });
  await expect(card(page)).toHaveCount(1);
  await expect(mapSvg(page)).toHaveCount(1);
  await waitForHydrated(page);
  await card(page).getByRole("button", { name: "Close the game card" }).click();
  await expect(card(page)).toHaveCount(0);
  const { x, y } = await flightSpot(page, "ISU at IOWA");
  await page.touchscreen.tap(x, y);
  await expect(card(page)).toContainText("Iowa Hawkeyes");
  await expect(flight(page, "ISU at IOWA")).toHaveAttribute("aria-pressed", "true");
  await expect(card(page).getByRole("link", { name: "Research matchup" })).toHaveAttribute("href", /\/cbb\/studio\/matchup/);
});

test("the zoom buttons zoom in, and the whole map comes back", async ({ page }) => {
  await open(page);
  expect(await scale(page)).toBe(1);
  await expect(page.getByRole("button", { name: "Zoom out" })).toBeDisabled();
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect.poll(() => scale(page)).toBeCloseTo(1.6);
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect.poll(() => scale(page)).toBeCloseTo(2.56);
  for (const button of await page.getByRole("button", { name: /^Zoom|whole map/ }).all()) {
    expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  }
  await page.getByRole("button", { name: "Show the whole map" }).click();
  await expect.poll(() => scale(page)).toBe(1);
  await expect(page.getByRole("button", { name: "Show the whole map" })).toHaveCount(0);
});

test("a pinch zooms in around the fingers", async ({ page }) => {
  await open(page);
  // Playwright has no two-finger touch, so the pinch is played as the pointer events a phone sends.
  await mapSvg(page).evaluate((svg) => {
    const box = svg.getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const send = (type: string, pointerId: number, x: number, y: number) =>
      (type === "pointerdown" ? svg : window).dispatchEvent(new PointerEvent(type, { pointerId, pointerType: "touch", clientX: x, clientY: y, bubbles: true }));
    send("pointerdown", 1, cx - 20, cy);
    send("pointerdown", 2, cx + 20, cy);
    for (let step = 1; step <= 10; step++) send("pointermove", 2, cx + 20 + step * 6, cy);
    send("pointerup", 1, cx - 20, cy);
    send("pointerup", 2, cx + 80, cy);
  });
  await expect.poll(() => scale(page)).toBeGreaterThan(2);
});

test("dragging the zoomed map moves it and chooses nothing", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect.poll(() => scale(page)).toBeCloseTo(2.56);
  const chosen = await page.locator('a[role="button"][aria-pressed="true"]').getAttribute("aria-label");
  const before = await zoomGroup(page).getAttribute("transform");
  const box = (await mapSvg(page).boundingBox())!;
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 60, start.y + 30, { steps: 6 });
  await page.mouse.up();
  await expect.poll(() => zoomGroup(page).getAttribute("transform")).not.toBe(before);
  await expect(page.locator('a[role="button"][aria-pressed="true"]')).toHaveAttribute("aria-label", chosen!);
});
