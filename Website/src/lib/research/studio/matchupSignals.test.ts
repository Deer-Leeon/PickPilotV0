import { describe, expect, it } from "vitest";
import type { RankedValue, TeamStatKey, TeamWindowProfile } from "@/data/types";
import { atsLabel, halfLabel, overLabel, schemeEdges } from "./matchupSignals";

const trend = (wins: number, losses: number, label: string) => ({ wins, losses, label });

describe("betting trend labels", () => {
  it("prints the stored record and its hit rate", () => {
    expect(atsLabel("NYK", trend(8, 3, "ATS"))).toBe("NYK ATS: 8-3 (73%)");
    expect(atsLabel("BOS", trend(5, 7, "ATS"))).toBe("BOS ATS: 5-7 (42%)");
    expect(overLabel(trend(7, 5, "O/U"))).toBe("Game O/U: 7-5 Over (58%)");
    expect(halfLabel("BOS", trend(9, 3, "1H ATS"))).toBe("BOS 1H ATS: 9-3 (75%)");
    expect(atsLabel("NYK", trend(0, 0, "ATS"))).toBeNull();
  });
});

describe("scheme edges", () => {
  it("keeps the three widest offense-against-defense gaps and skips a tie", () => {
    const away = profile({ reb: 5, fg3Pct: 1 });
    const home = profile({ reb: 1 }, { reb: 20, fg3Pct: 10 });
    expect(schemeEdges(away, home, "NYK", "BOS")).toEqual([
      { side: "away", text: "NYK #5 Rebounds vs BOS #20 Rebounds Allowed" },
      { side: "home", text: "BOS #1 Rebounds vs NYK #15 Rebounds Allowed" },
      { side: "away", text: "NYK #1 Threes vs BOS #10 Threes Allowed" },
    ]);
  });
});

function profile(offense: Partial<Record<TeamStatKey, number>> = {}, defense: Partial<Record<TeamStatKey, number>> = {}): TeamWindowProfile {
  const ranked = (ranks: Partial<Record<TeamStatKey, number>>): Record<TeamStatKey, RankedValue> => ({
    pts: rank(ranks.pts),
    fgPct: rank(ranks.fgPct),
    fg3Pct: rank(ranks.fg3Pct),
    reb: rank(ranks.reb),
    ast: rank(ranks.ast),
    tov: rank(ranks.tov),
    pace: rank(ranks.pace),
  });
  return { radar: { off: 1, def: 1, pace: 1, threes: 1, reb: 1, tov: 1 }, offense: ranked(offense), defense: ranked(defense) };
}

function rank(value: number | undefined): RankedValue {
  return { value: 1, rank: value ?? 15 };
}
