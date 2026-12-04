import { describe, expect, it } from "vitest";
import type { Game, MarketSide } from "@/data/types";
import { SLATE_FILTER_HINTS, SLATE_FILTER_LABELS, isCloseLine, isNationalTv, matchesSlateFilter, nationalTvCount } from "./slateFilter";

function side(line: number | null): MarketSide {
  return { line, price: -110, book: "FD", isBest: false };
}

function matchup(id: string, network: string, homeSpread: number | null): Game {
  const team = (abbr: string) => ({
    id: abbr.toLowerCase(),
    leagueId: "nba" as const,
    abbr,
    city: abbr,
    nickname: abbr,
    fullName: abbr,
    color: "#000000",
    logoKey: null,
    venue: null,
  });
  return {
    id,
    leagueId: "nba",
    date: "2026-11-14",
    startsAt: "2026-11-14T00:30:00Z",
    status: "scheduled",
    network,
    venue: { name: "Arena", city: "City" },
    away: { team: team("NYK"), record: { wins: 1, losses: 1 } },
    home: { team: team("BOS"), record: { wins: 1, losses: 1 } },
    markets: {
      spread: { away: side(homeSpread === null ? null : -homeSpread), home: side(homeSpread) },
      moneyline: { away: side(null), home: side(null) },
      total: { over: side(220), under: side(220) },
    },
  };
}

describe("slate filters", () => {
  const games = [matchup("national", "TNT", -4.5), matchup("pass", "NBA LP", -2), matchup("open", "ESPN", null)];

  it("counts TNT and ESPN as national television and leaves League Pass out", () => {
    expect(isNationalTv("TNT")).toBe(true);
    expect(isNationalTv("NBA LP")).toBe(false);
    expect(nationalTvCount(games)).toBe(2);
  });

  it("treats a spread of 3.5 or under as close, and a missing line as not close", () => {
    expect(isCloseLine(games[1]!)).toBe(true);
    expect(isCloseLine(games[0]!)).toBe(false);
    expect(isCloseLine(games[2]!)).toBe(false);
    expect(matchesSlateFilter(games[1]!, "close")).toBe(true);
    expect(matchesSlateFilter(games[0]!, "all")).toBe(true);
  });

  it("explains each filter in words that match what it keeps", () => {
    expect(SLATE_FILTER_HINTS.national).toBe("On TNT, ESPN, ABC or NBC");
    expect(SLATE_FILTER_HINTS.close).toBe("Spread of 3.5 points or less");
    expect(SLATE_FILTER_LABELS.close).toBe("Close ≤ 3.5");
  });
});
