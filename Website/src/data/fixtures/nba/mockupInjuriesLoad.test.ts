import { describe, expect, it } from "vitest";
import { formatWithout } from "@/lib/research/teammateWithout";
import { loadMockupInjuries } from "./mockupInjuriesLoad";
import { loadMockupCast } from "./realMatchupLoad";

describe("loadMockupInjuries", () => {
  it("gives each of the five players both clubs' saved report", () => {
    const cast = loadMockupCast();
    const rows = loadMockupInjuries();
    expect(rows.map((row) => row.playerId)).toEqual(cast.map((player) => player.id));
    for (const [index, row] of rows.entries()) {
      const club = row.side === "away" ? row.away : row.home;
      expect(club?.team.abbr).toBe(cast[index]?.teamAbbr);
      if (!row.saved) {
        expect(row.away?.entries ?? []).toEqual([]);
        continue;
      }
      for (const entry of [...(row.away?.entries ?? []), ...(row.home?.entries ?? [])]) {
        if (entry.minutes === null) expect(entry.points).toBeNull();
        else expect(entry.averagesSeason).not.toBeNull();
        if (entry.withoutHim) {
          expect(entry.withoutHim.withoutGames).toBeGreaterThanOrEqual(3);
          expect(entry.withoutHim.togetherGames).toBeGreaterThanOrEqual(3);
          expect(formatWithout(entry.withoutHim)).toMatch(/^\S.* \d+\.\d to \d+\.\d points, \d+ games without$/);
        }
      }
    }
  });

  it("finds a teammate line on at least one saved report", () => {
    const lines = loadMockupInjuries().flatMap((row) => [...(row.away?.entries ?? []), ...(row.home?.entries ?? [])]).filter((entry) => entry.withoutHim);
    expect(lines.length).toBeGreaterThan(0);
  });
});
