import { describe, expect, it } from "vitest";
import type { TeamStatKey, TeamWindowProfile } from "@/data/types";
import { rankEdge, teamRankRibbon } from "./teamRankRibbon";

function profile(radar: TeamWindowProfile["radar"]): TeamWindowProfile {
  const stat = { value: 10, rank: 15 };
  const stats = Object.fromEntries((["pts", "fgPct", "fg3Pct", "reb", "ast", "tov", "pace"] as TeamStatKey[]).map((key) => [key, stat])) as TeamWindowProfile["offense"];
  return { radar, offense: stats, defense: stats };
}

describe("teamRankRibbon", () => {
  it("marks the lower rank as the advantage and leaves a tie unmarked", () => {
    const cells = teamRankRibbon(
      profile({ off: 4, def: 10, pace: 8, threes: 1, reb: 12, tov: 5 }),
      profile({ off: 2, def: 10, pace: 20, threes: 6, reb: 3, tov: 9 }),
    );
    expect(cells.map((cell) => [cell.label, cell.advantage])).toEqual([
      ["OFF", "home"],
      ["DEF", "none"],
      ["PACE", "away"],
      ["3PM", "away"],
      ["REB", "home"],
      ["TOV", "away"],
    ]);
  });
});

describe("rankEdge", () => {
  it("treats the lower rank as better and a tie or a missing rank as even", () => {
    expect(rankEdge(4, 15)).toBe("better");
    expect(rankEdge(27, 15)).toBe("worse");
    expect(rankEdge(8, 8)).toBe("tie");
    expect(rankEdge(Number.NaN, 4)).toBe("tie");
  });
});
