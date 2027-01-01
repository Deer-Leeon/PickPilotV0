import { auditPage, openCase } from "./audit";
import { expect, test } from "./phoneTest";
import { compareIssues, issueKeys, knownFor } from "./knownIssues";

/** Tatum on 25 Dec, MIA at BOS, scheduled, with Amari Williams OUT. */
const PLAYER = "/nba/studio/players?player=jayson-tatum&date=2026-12-25&game=mia-bos";
const SEARCH = { name: "Players filter search", path: PLAYER, open: "Filters" };
const FILTERS = { name: "Players filters", path: "/nba/studio/players?player=jayson-tatum&date=2026-12-08&game=bos-atl", open: "Filters" };

test("Players filters and Filter search pass the phone check", async ({ page }, testInfo) => {
  for (const phoneCase of [FILTERS, SEARCH]) {
    const { issues } = await auditPage(page, phoneCase);
    const setup = issues.filter((issue) => issue.startsWith("setup:"));
    expect(setup, `${phoneCase.path} could not be set up`).toEqual([]);
    const { added, fixed } = compareIssues(issueKeys(issues), knownFor(testInfo.project.name, phoneCase.name));
    expect.soft(added, "New phone problems. Fix them; see docs/PHONE.md").toEqual([]);
    expect.soft(fixed, "Fixed. Remove these from e2e/phone/known-issues.json").toEqual([]);
  }
});

test("usage, back to back and a teammate name find the real controls", async ({ page }) => {
  expect(await openCase(page, SEARCH)).toEqual([]);
  const drawer = page.locator("[data-filter-body]").filter({ visible: true }).first();
  const search = drawer.getByLabel("Search filters");
  await search.fill("usage");
  await expect(drawer.locator('[data-filter-panel="search"] input[data-chip="usg"]')).toBeVisible();
  await expect(drawer.locator('[data-filter-panel="suggested"]')).toBeHidden();
  await search.fill("dvp");
  await expect(drawer.locator('[data-filter-panel="search"] input[data-chip="dvp"]')).toBeVisible();
  await search.fill("back to back");
  await expect(drawer.locator('[data-filter-panel="search"] input[data-chip="b2b"]')).toBeVisible();
  await search.fill("white");
  const white = drawer.locator('[data-teammate="derrick-white"]').filter({ visible: true });
  await expect(white).toBeVisible();
  await expect(drawer.locator('[data-teammate="amari-williams"]').filter({ visible: true })).toHaveCount(0);
  const sample = page.locator("[data-window-sample]").filter({ visible: true }).first();
  const cells = () => sample.locator("[data-log-cell]").filter({ visible: true });
  const before = await cells().evaluateAll((nodes) => nodes.map((node) => `${node.getAttribute("data-opp")}|${node.getAttribute("data-home")}|${node.textContent}`));
  await white.getByRole("radio", { name: "Derrick White Without", exact: true }).click();
  await expect(page).toHaveURL(/out:derrick-white/);
  await expect(drawer.getByLabel("Active filters")).toContainText("White Without");
  await expect(cells().first()).toBeVisible();
  const without = await cells().evaluateAll((nodes) => nodes.map((node) => `${node.getAttribute("data-opp")}|${node.getAttribute("data-home")}|${node.textContent}`));
  expect(without).not.toEqual(before);
});
