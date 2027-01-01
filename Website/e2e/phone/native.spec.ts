import { expect, test, waitForHydrated, type Page } from "./phoneTest";

/**
 * Rules 12 to 16 in `docs/PHONE.md`: a tap answers at once, sheets move out as
 * they move in, Back returns to the scroll position, the keyboard has room,
 * and the browser bar and the installed app take Studio's colours.
 */
/** Dec 10 keeps the long list. An unpinned Leaders follows the clock and can open a night with no props. */
const LEADERS = "/nba/studio/leaders?date=2026-12-10";
const tabBar = (page: Page) => page.locator("[data-tab-bar]");
// Pages already visited stay in the document, hidden, so the scroller is the one on screen.
const pageScroller = (page: Page) => page.locator("[data-page-scroller]").filter({ visible: true }).first();

async function open(page: Page, path: string) {
  await page.goto(path, { waitUntil: "domcontentloaded" });
  await expect(tabBar(page)).toBeVisible();
  // The listeners that answer a tap are set once the page has hydrated.
  await expect(page.locator('[role="status"][aria-label^="Loading"]')).toHaveCount(0);
  await waitForHydrated(page);
}

async function scrollTo(page: Page, top: number) {
  await pageScroller(page).evaluate((element, value) => element.scrollTo({ top: value }), top);
  // Positions are saved on the next frame.
  await page.waitForTimeout(100);
}

test("a tapped tab is current at once, and a slow page shows the progress line", async ({ page }) => {
  // Every page request after the first load is held back, prefetches included, so Leaders cannot be ready early.
  await page.route(
    (url) => url.searchParams.has("_rsc"),
    async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    },
  );
  await page.goto("/nba/studio", { waitUntil: "domcontentloaded" });
  await expect(tabBar(page)).toBeVisible();
  await waitForHydrated(page);
  await page.waitForTimeout(500);
  const leaders = tabBar(page).getByRole("link", { name: "Leaders" });
  await leaders.click();
  await expect(leaders).toHaveAttribute("aria-current", "page", { timeout: 300 });
  await expect(page.locator("[data-nav-progress]")).toHaveCount(1, { timeout: 1000 });
  await expect(page).toHaveURL(/\/studio\/leaders/, { timeout: 10_000 });
  await expect(page.locator("[data-nav-progress]")).toHaveCount(0);
});

test("Back returns a page to where it was scrolled, and so does coming back to its tab", async ({ page }) => {
  await open(page, LEADERS);
  await scrollTo(page, 600);
  const top = await pageScroller(page).evaluate((element) => element.scrollTop);
  expect(top).toBeGreaterThan(300);
  const row = page.locator("[data-page-scroller] a[href*='/studio/players']").filter({ visible: true });
  const target = await row.evaluateAll((links) => {
    const inView = links.find((link) => {
      const box = link.getBoundingClientRect();
      return box.top > 120 && box.bottom < window.innerHeight - 80;
    });
    return inView ? links.indexOf(inView) : -1;
  });
  expect(target).toBeGreaterThanOrEqual(0);
  await row.nth(target).click();
  await expect(page).toHaveURL(/\/studio\/players/);
  await page.goBack();
  await expect(page).toHaveURL(/\/studio\/leaders/);
  await expect.poll(() => pageScroller(page).evaluate((element) => element.scrollTop)).toBeGreaterThan(top - 2);

  await tabBar(page).getByRole("link", { name: "Games" }).click();
  await expect(page).toHaveURL(/\/studio(\?|$)/);
  await tabBar(page).getByRole("link", { name: "Leaders" }).click();
  await expect(page).toHaveURL(/\/studio\/leaders/);
  await expect.poll(() => pageScroller(page).evaluate((element) => element.scrollTop)).toBeGreaterThan(top - 2);
});

test("tapping the tab already open scrolls its page to the top", async ({ page }) => {
  await open(page, LEADERS);
  await scrollTo(page, 600);
  await tabBar(page).getByRole("link", { name: "Leaders" }).click();
  await expect.poll(() => pageScroller(page).evaluate((element) => element.scrollTop)).toBe(0);
  await expect(page).toHaveURL(/\/studio\/leaders/);
});

test("a search field asks for a Search key, and the tab bar steps aside while it is in use", async ({ page }) => {
  await open(page, LEADERS);
  const search = page.getByRole("searchbox").filter({ visible: true }).first();
  await expect(search).toHaveAttribute("enterkeyhint", "search");
  await expect(search).toHaveAttribute("autocorrect", "off");
  await search.focus();
  await expect(tabBar(page)).toBeHidden();
  await search.fill("hart");
  await search.press("Enter");
  await expect(search).not.toBeFocused();
  await expect(search).toHaveValue("hart");
  await expect(tabBar(page)).toBeVisible();
});

test("the × slides a sheet back down before it goes", async ({ page }) => {
  await open(page, "/nba/studio");
  await page.locator('[data-panel-trigger="standOuts"]').filter({ visible: true }).first().click();
  const dialog = page.locator('[role="dialog"]');
  await expect(dialog).toHaveCount(1);
  await page.waitForTimeout(300);
  await dialog.getByRole("button", { name: "Close" }).click();
  const leaving = await page.evaluate(() =>
    (document.querySelector('[role="dialog"]')?.getAnimations() ?? []).map((animation) => (animation as CSSAnimation).animationName),
  );
  expect(leaving).toContain("sheet-down");
  await expect(dialog).toHaveCount(0);
});

for (const palette of ["original", "harbor"] as const) {
  test(`the browser bar takes the top bar's colour in ${palette}`, async ({ page }) => {
    await open(page, palette === "harbor" ? "/nba/studio?palette=harbor" : "/nba/studio");
    await expect
      .poll(() =>
        page.evaluate(() => {
          const panel = getComputedStyle(document.querySelector(".theme-studio")!).getPropertyValue("--color-panel").trim();
          const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].map((meta) => meta.content);
          return metas.length > 0 && metas.every((content) => content === panel);
        }),
      )
      .toBe(true);
  });
}

test("PickPilot installs as an app with its icons", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
  expect(manifest.start_url).toBe("/nba/studio");
  for (const icon of [...manifest.icons.map((entry: { src: string }) => entry.src), "/apple-icon"]) {
    const response = await request.get(icon);
    expect(response.status(), icon).toBe(200);
    expect(response.headers()["content-type"], icon).toBe("image/png");
  }
});

test("a tap draws Studio's own pressed fill, not the browser's grey flash", async ({ page }) => {
  await open(page, "/nba/studio");
  const highlight = await tabBar(page)
    .getByRole("link", { name: "Games" })
    .evaluate((element) => getComputedStyle(element).getPropertyValue("-webkit-tap-highlight-color"));
  expect(highlight.replace(/\s/g, "")).toBe("rgba(0,0,0,0)");
});
