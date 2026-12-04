import { describe, expect, it } from "vitest";
import type { TeamStatKey, TeamWindowProfile } from "@/data/types";
import { courtCallouts } from "./courtCallouts";

function profile(partial: Partial<TeamWindowProfile> = {}): TeamWindowProfile {
  const stat = (value: number, rank: number) => ({ value, rank });
  const stats = Object.fromEntries(
    (["pts", "fgPct", "fg3Pct", "reb", "ast", "tov", "pace"] as TeamStatKey[]).map((key) => [key, stat(10, 15)]),
  ) as TeamWindowProfile["offense"];
  return {
    radar: { off: 4, def: 3, pace: 15, threes: 1, reb: 8, tov: 12 },
    offense: { ...stats, fg3Pct: stat(40.2, 1), pace: stat(99.1, 15) },
    defense: stats,
    ...partial,
  };
}

describe("courtCallouts", () => {
  it("pairs each zone with the opponent rank it names", () => {
    const away = profile();
    const home = profile();
    away.radar = { ...away.radar, reb: 5 };
    home.radar = { ...home.radar, reb: 11 };
    away.offense.pace = { value: 96.8, rank: 27 };
    const notes = courtCallouts("NYK", "BOS", away, home);
    expect(notes.map((note) => note.text)).toEqual([
      "NYK #1 3PT · 40.2% (vs BOS #3 DEF)",
      "NYK #5 REB · BOS #11 REB",
      "BOS #3 DEF · NYK #4 OFF",
      "BOS #15 PACE · NYK #27 PACE",
    ]);
  });

  it("leaves out a three-point percentage that is not a real number", () => {
    const away = profile();
    away.offense.fg3Pct = { value: Number.NaN, rank: 1 };
    expect(courtCallouts("NYK", "BOS", away, profile())[0]?.text).toBe("NYK #1 3PT (vs BOS #3 DEF)");
  });

  it("leaves out an opponent rank that is not a real number", () => {
    const home = profile();
    home.radar = { ...home.radar, def: Number.NaN };
    const notes = courtCallouts("NYK", "BOS", profile(), home);
    expect(notes[0]?.text).toBe("NYK #1 3PT · 40.2%");
    expect(notes[2]?.text).toBe("NYK #4 OFF");
  });
});
