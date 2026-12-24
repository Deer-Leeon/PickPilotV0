import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { balldontlieDir, cbbDir, cbbVendorDir, nbaDir, readSecret } from "./dataPaths";

const DATA = "PICKPILOT_DATA";
const SECRET = "PICKPILOT_TEST_SECRET";

describe("data paths", () => {
  const previous = process.env[DATA];

  afterEach(() => {
    if (previous === undefined) delete process.env[DATA];
    else process.env[DATA] = previous;
    delete process.env[SECRET];
  });

  it("uses the repo folders when no data folder is set", () => {
    delete process.env[DATA];
    expect(nbaDir()).toMatch(/Website\/src\/data\/fixtures\/nba$/);
    expect(cbbDir()).toMatch(/Website\/src\/data\/fixtures\/cbb$/);
    expect(balldontlieDir()).toMatch(/vendor-samples\/balldontlie$/);
    expect(cbbVendorDir()).toMatch(/vendor-samples\/cbb$/);
  });

  it("puts both folders under the named data folder", () => {
    const data = mkdtempSync(join(tmpdir(), "pickpilot-data-"));
    process.env[DATA] = data;
    expect(nbaDir()).toBe(join(data, "nba"));
    expect(cbbDir()).toBe(join(data, "cbb"));
    expect(balldontlieDir()).toBe(join(data, "balldontlie"));
    expect(cbbVendorDir()).toBe(join(data, "cbb-vendor"));
  });

  it("reads a secret from the environment before .env", () => {
    process.env[SECRET] = " from-env ";
    expect(readSecret(SECRET)).toBe("from-env");
  });
});
