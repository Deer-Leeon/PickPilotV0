import { describe, expect, it } from "vitest";
import { ensureSavedCbb, readSavedCbbFromFiles } from "./savedCbbLoad";

describe("college saved files", () => {
  it("reads the repo seed in tests, even when Supabase keys are set", async () => {
    const files = readSavedCbbFromFiles();
    expect(files.teams.length).toBeGreaterThan(0);
    expect(files.games.length).toBeGreaterThan(0);
    const loaded = await ensureSavedCbb();
    expect(loaded.games).toEqual(files.games);
    expect(loaded.revision).toBe(0);
    expect(files.props.some((row) => row.playerId === "4711255" && row.date === "2026-12-22")).toBe(true);
  });
});
