import { describe, expect, it } from "vitest";
import type { Game } from "@/data/types";
import {
  availableCollegeShows,
  formatCollegeShows,
  hasStudioLine,
  isCloseStudioLine,
  isTop25StudioGame,
  matchesCollegeFilters,
  matchesStudioFilter,
  nightConferences,
  nightHasNational,
  parseCollegeShows,
} from "./studioSlate";

function game(network: string, line: number | null): Game {
  return {
    network,
    markets: line === null && network === "" ? null : { spread: { home: { line } } },
  } as Game;
}

function collegeGame(partial: {
  awayRank?: number;
  homeRank?: number;
  awayConf?: string;
  homeConf?: string;
  line?: number | null;
  markets?: Game["markets"];
}): Game {
  const markets = partial.markets !== undefined ? partial.markets : partial.line === undefined ? null : ({ spread: { home: { line: partial.line } } } as Game["markets"]);
  return {
    network: "",
    markets,
    away: { rank: partial.awayRank, team: { conference: partial.awayConf } },
    home: { rank: partial.homeRank, team: { conference: partial.homeConf } },
  } as Game;
}

describe("studio slate filter", () => {
  it("treats TNT as national and League Pass as not", () => {
    expect(matchesStudioFilter(game("TNT", 7.5), "national")).toBe(true);
    expect(matchesStudioFilter(game("NBA LP", 1.5), "national")).toBe(false);
  });

  it("keeps a posted spread of 3.5 or less and drops a missing line", () => {
    expect(isCloseStudioLine(game("TNT", 3.5))).toBe(true);
    expect(isCloseStudioLine(game("TNT", -2.5))).toBe(true);
    expect(isCloseStudioLine(game("TNT", 7.5))).toBe(false);
    expect(isCloseStudioLine(game("TNT", null))).toBe(false);
  });
});

describe("college slate filters", () => {
  it("keeps a Top 25 game when either club is ranked", () => {
    expect(isTop25StudioGame(collegeGame({ awayRank: 4 }))).toBe(true);
    expect(isTop25StudioGame(collegeGame({ homeRank: 12 }))).toBe(true);
    expect(isTop25StudioGame(collegeGame({}))).toBe(false);
  });

  it("treats a missing board as no line", () => {
    expect(hasStudioLine(collegeGame({}))).toBe(false);
    expect(hasStudioLine(collegeGame({ line: 3.5 }))).toBe(true);
  });

  it("lists the conferences that play that night and skips a club with none", () => {
    expect(
      nightConferences([
        collegeGame({ awayConf: "Big Ten", homeConf: "Atlantic Coast" }),
        collegeGame({ awayConf: "Atlantic Coast" }),
      ]),
    ).toEqual(["Atlantic Coast", "Big Ten"]);
  });

  it("hides National TV when every network is empty, and Close when no spread is posted", () => {
    const night = [collegeGame({}), collegeGame({ awayRank: 1 })];
    expect(nightHasNational(night)).toBe(false);
    expect(availableCollegeShows(night)).toEqual(["top25", "lined"]);
    expect(availableCollegeShows([collegeGame({ line: 2.5 })])).toEqual(["top25", "lined", "close"]);
  });

  it("requires every chosen filter, including conference", () => {
    const rankedLined = collegeGame({ awayRank: 3, awayConf: "Big Ten", homeConf: "SEC", line: 2 });
    const rankedBare = collegeGame({ awayRank: 3, awayConf: "Big Ten", homeConf: "SEC" });
    expect(matchesCollegeFilters(rankedLined, ["top25", "lined"], "Big Ten")).toBe(true);
    expect(matchesCollegeFilters(rankedBare, ["top25", "lined"], "Big Ten")).toBe(false);
    expect(matchesCollegeFilters(rankedLined, ["top25"], "ACC")).toBe(false);
    expect(matchesCollegeFilters(rankedLined, [], null)).toBe(true);
  });

  it("reads and writes the show list in a stable order", () => {
    expect(parseCollegeShows("lined,top25,nope")).toEqual(["top25", "lined"]);
    expect(formatCollegeShows(["lined", "top25"])).toBe("top25,lined");
    expect(formatCollegeShows([])).toBeNull();
  });
});
