import { auditPage, openCase } from "./audit";
import { expect, test } from "./phoneTest";
import { compareIssues, issueKeys, knownFor } from "./knownIssues";

/** Tatum on 25 Dec, MIA at BOS, scheduled, with Amari Williams OUT. */
const PLAYER = "/nba/studio/players?player=jayson-tatum&date=2026-12-25&game=mia-bos";
const TEAMMATES = { name: "Players teammates", path: PLAYER, open: "Filters" };
const FILTERS = { name: "Players filters", path: "/nba/studio/players?player=jayson-tatum&date=2026-12-08&game=bos-atl", open: "Filters" };

test("Players filters and Teammates pass the phone check", async ({ page }, testInfo) => {
  for (const phoneCase of [FILTERS, TEAMMATES]) {
    const { issues } = await auditPage(page, phoneCase);
    const setup = issues.filter((issue) => issue.startsWith("setup:"));
    expect(setup, `${phoneCase.path} could not be set up`).toEqual([]);
    const { added, fixed } = compareIssues(issueKeys(issues), knownFor(testInfo.project.name, phoneCase.name));
    expect.soft(added, "New phone problems. Fix them; see docs/PHONE.md").toEqual([]);
    expect.soft(fixed, "Fixed. Remove these from e2e/phone/known-issues.json").toEqual([]);
  }
});

test("With and Without change the chart, and a teammate out tonight is on the list", async ({ page }) => {
  expect(await openCase(page, TEAMMATES)).toEqual([]);
  const drawer = page.locator("[data-filter-body]").filter({ visible: true }).first();
  const williams = drawer.locator('[data-teammate="amari-williams"]');
  await expect(williams).toBeVisible();
  await expect(williams.locator("[data-injury-mark]")).toBeVisible();
  const white = drawer.locator('[data-teammate="derrick-white"]');
  await expect(white).toBeVisible();
  const sample = page.locator("[data-window-sample]").filter({ visible: true }).first();
  const cells = () => sample.locator("[data-log-cell]").filter({ visible: true });
  const before = await cells().evaluateAll((nodes) => nodes.map((node) => `${node.getAttribute("data-opp")}|${node.getAttribute("data-home")}|${node.textContent}`));
  await white.getByRole("radio", { name: "Derrick White Without", exact: true }).click();
  await expect(page).toHaveURL(/out:derrick-white/);
  await expect(drawer.getByLabel("Active filters")).toContainText("White Without");
  await expect(cells().first()).toBeVisible();
  const without = await cells().evaluateAll((nodes) => nodes.map((node) => `${node.getAttribute("data-opp")}|${node.getAttribute("data-home")}|${node.textContent}`));
  expect(without).not.toEqual(before);
  await white.getByRole("radio", { name: "Derrick White With", exact: true }).click();
  await expect(page).toHaveURL(/with:derrick-white/);
  await expect(page).not.toHaveURL(/out:derrick-white/);
  await expect(drawer.getByLabel("Active filters")).toContainText("White With");
  await williams.getByRole("radio", { name: "Amari Williams Without", exact: true }).click();
  await expect(page).toHaveURL(/out:amari-williams/);
});

test("an old out: link still opens Without", async ({ page }) => {
  expect(await openCase(page, { name: "Players teammates old out", path: `${PLAYER}&filters=out:derrick-white`, open: "Filters" })).toEqual([]);
  const drawer = page.locator("[data-filter-body]").filter({ visible: true }).first();
  await expect(drawer.getByRole("radio", { name: "Derrick White Without", exact: true })).toBeChecked();
  await expect(drawer.getByLabel("Active filters")).toContainText("White Without");
});
