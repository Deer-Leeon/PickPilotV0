import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { auditPage } from "./audit";
import { caseSlug, PHONE_CASES } from "./cases";
import { compareIssues, issueKeys, knownFor, recordCase, RECORDING, SCREENSHOT_DIR } from "./knownIssues";

/**
 * Every Studio and map case, at each phone width (one Playwright project per
 * width). The page check runs in phone mode and its findings are compared
 * with `known-issues.json`, which only shrinks: see `docs/PHONE.md`.
 */
for (const phoneCase of PHONE_CASES) {
  test(phoneCase.name, async ({ page }, testInfo) => {
    const project = testInfo.project.name;
    const { issues, screenshot } = await auditPage(page, phoneCase);

    const setup = issues.filter((issue) => issue.startsWith("setup:"));
    expect(setup, `${phoneCase.path} could not be set up`).toEqual([]);
    await testInfo.attach("screen", { body: screenshot, contentType: "image/jpeg" });

    const found = issueKeys(issues);
    if (RECORDING) {
      recordCase(project, phoneCase.name, found);
      const file = path.join(SCREENSHOT_DIR, project, `${caseSlug(phoneCase.name)}.jpg`);
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, screenshot);
      return;
    }

    const { added, fixed } = compareIssues(found, knownFor(project, phoneCase.name));
    expect.soft(added, "New phone problems. Fix them; see docs/PHONE.md").toEqual([]);
    expect.soft(fixed, "Fixed. Remove these from e2e/phone/known-issues.json").toEqual([]);
  });
}
