import { describe, expect, it } from "vitest";
import type { RankedValue, TeamProfile, TeamStatKey, TeamWindowProfile } from "@/data/types";
import { comparisonGap, linesSummary, teamLines } from "./teamLines";

const KEYS: TeamStatKey[] = ["pts", "fgPct", "fg3Pct", "reb", "ast", "tov", "pace"];

function side(values: Partial<Record<TeamStatKey, RankedValue>>, fallback: RankedValue): Record<TeamStatKey, RankedValue> {
  return Object.fromEntries(KEYS.map((key) => [key, values[key] ?? fallback])) as Record<TeamStatKey, RankedValue>;
}

function profile(offense: Partial<Record<TeamStatKey, RankedValue>>, defense: Partial<Record<TeamStatKey, RankedValue>>): TeamWindowProfile {
  const even = { value: 100, rank: 15 };
  return {
    radar: { off: 15, def: 15, pace: 15, threes: 15, reb: 15, tov: 15 },
    offense: side(offense, even),
    defense: side(defense, even),
  };
}

describe("teamLines", () => {
  it("gives the edge to the better league rank", () => {
    const attacker = profile({ pts: { value: 118, rank: 3 } }, {});
    const defender = profile({}, { pts: { value: 112, rank: 20 } });
    const points = teamLines(attacker, defender).find((line) => line.key === "pts");
    expect(points?.offense).toEqual({ value: 118, rank: 3 });
    expect(points?.defense).toEqual({ value: 112, rank: 20 });
    expect(points?.edge?.side).toBe("offense");
    expect(points?.edge?.width).toBeGreaterThan(0);
  });

  it("draws no bar on equal ranks", () => {
    expect(teamLines(profile({}, {}), profile({}, {})).every((line) => line.edge === null)).toBe(true);
  });

  it("follows rank for turnovers, not the raw count", () => {
    const attacker = profile({ tov: { value: 11, rank: 2 } }, {});
    const defender = profile({}, { tov: { value: 16, rank: 25 } });
    expect(teamLines(attacker, defender).find((line) => line.key === "tov")?.edge?.side).toBe("offense");
  });

  it("leaves a missing figure out instead of drawing 0, and never compares pace", () => {
    const attacker = profile({ fgPct: { value: 0, rank: 30 } }, {});
    const lines = teamLines(attacker, profile({}, {}));
    expect(lines.map((line) => line.key)).toEqual(["pts", "fg3Pct", "reb", "ast", "tov"]);
  });

  it("flips the sides when the clubs swap", () => {
    const bos = profile({ pts: { value: 118, rank: 3 } }, { pts: { value: 104, rank: 2 } });
    const nyk = profile({ pts: { value: 108, rank: 22 } }, { pts: { value: 115, rank: 24 } });
    expect(teamLines(bos, nyk).find((line) => line.key === "pts")?.edge?.side).toBe("offense");
    expect(teamLines(nyk, bos).find((line) => line.key === "pts")?.edge?.side).toBe("defense");
  });
});

describe("linesSummary", () => {
  const attacker = profile({ pts: { value: 118, rank: 3 }, reb: { value: 46, rank: 4 } }, {});
  const defender = profile({}, { ast: { value: 22, rank: 1 } });

  it("names the side with more edges", () => {
    expect(linesSummary("BOS", "NYK", teamLines(attacker, defender))).toBe("BOS offense has the edge in 2 of 6.");
    expect(linesSummary("NYK", "BOS", teamLines(profile({}, {}), defender))).toBe("BOS defense has the edge in 1 of 6.");
  });

  it("calls an even count a split, and has nothing to say without rows", () => {
    expect(linesSummary("BOS", "NYK", teamLines(profile({}, {}), profile({}, {})))).toBe("BOS offense and NYK defense split the 6 rows.");
    expect(linesSummary("BOS", "NYK", [])).toBeNull();
  });
});

describe("comparisonGap", () => {
  const window = profile({}, {});
  const full: TeamProfile = { l3: window, l5: window, l10: window, l20: window, season: window, prior: window };
  const club = (abbr: string, profile: TeamProfile) => ({ abbr, profile });

  it("is null when both clubs have the sample", () => {
    expect(comparisonGap(club("NYK", full), club("MIA", full), "l20", "L20")).toBeNull();
  });

  it("names the club short of a recent window, with the window's size", () => {
    expect(comparisonGap(club("NYK", { ...full, l20: null }), club("MIA", full), "l20", "L20")).toBe("Not enough games for L20: NYK has fewer than 20 this season.");
    expect(comparisonGap(club("NYK", { ...full, l10: null }), club("MIA", { ...full, l10: null }), "l10", "L10")).toBe("Neither club has 10 games this season.");
  });

  it("says when last season is not saved", () => {
    expect(comparisonGap(club("NYK", full), club("MIA", { ...full, prior: null }), "prior", "'25-'26")).toBe("No '25-'26 season saved for MIA.");
    expect(comparisonGap(club("NYK", { ...full, prior: null }), club("MIA", { ...full, prior: null }), "prior", "'24-'25")).toBe("No '24-'25 season saved for either club.");
  });
});
