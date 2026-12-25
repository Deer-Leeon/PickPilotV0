import { describe, expect, it } from "vitest";
import { cbbGames } from "@/data/cbbSchedule";
import { readSavedCbbFromFiles } from "@/data/savedCbbLoad";
import { buildCollegeLeaders } from "./collegeLeaders";

describe("college Leaders", () => {
  const saved = readSavedCbbFromFiles();
  const games = cbbGames(saved);

  it("ranks Jeremy Fears Jr. on the seed night with a real sample", () => {
    const rows = buildCollegeLeaders(saved, "2026-12-22", games);
    expect(rows.some((row) => row.target.kind === "player" && row.target.playerId === "cbb-4711255" && row.target.stat === "PTS")).toBe(true);
    expect(rows.every((row) => row.sample >= 8 && row.line !== null && row.line >= 1.5 && row.price !== 0 && row.grade === null && row.headshotKey === null)).toBe(true);
  });

  it("drops a short sample and a missing line, and a night with no props stays empty", () => {
    expect(buildCollegeLeaders(saved, "2026-11-02", games)).toEqual([]);
    expect(buildCollegeLeaders({ ...saved, props: [] }, "2026-12-22", games)).toEqual([]);
    const thin = {
      ...saved,
      logs: saved.logs.filter((row) => row.playerId !== "4711255" || row.date <= "2026-11-10"),
    };
    expect(buildCollegeLeaders(thin, "2026-12-22", games).some((row) => row.target.kind === "player" && row.target.playerId === "cbb-4711255")).toBe(false);
  });
});
