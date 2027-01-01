import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { writeSavedNbaFiles } from "./savedFiles";
import type { SavedNba } from "./savedNba";

const sample: SavedNba = {
  revision: 0,
  schedule: [],
  lines: [],
  bdlLines: [],
  logs: [],
  lineups: [],
  injuries: { savedAt: null, entries: [] },
  props: [],
  zones: [],
  averages: [],
  advanced: [],
  tracking: [],
  playTypes: [],
  standings: [],
  gameIds: [],
  rosters: [],
};

describe("writeSavedNbaFiles", () => {
  it("writes the files a recovered save needs to open", () => {
    const dir = mkdtempSync(join(tmpdir(), "pickpilot-save-"));
    writeSavedNbaFiles(sample, dir);
    expect(JSON.parse(readFileSync(join(dir, "real-schedule.json"), "utf8"))).toEqual([]);
    expect(JSON.parse(readFileSync(join(dir, "real-game-ids.json"), "utf8"))).toEqual([]);
    expect(JSON.parse(readFileSync(join(dir, "real-rosters.json"), "utf8"))).toEqual([]);
  });
});
