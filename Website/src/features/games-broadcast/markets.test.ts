import { describe, expect, it } from "vitest";
import type { Game, MarketSide } from "@/data/types";
import { broadcastMarketPills } from "./markets";

function side(line: number | null, price = -110): MarketSide {
  return { line, price, book: "FD", isBest: false };
}

function matchup(homeSpread: number | null, total: number | null = 220): Game {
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
    id: "nyk-bos",
    leagueId: "nba",
    date: "2026-11-14",
    startsAt: "2026-11-14T00:30:00Z",
    status: "scheduled",
    network: "TNT",
    venue: { name: "Arena", city: "City" },
    away: { team: team("NYK"), record: { wins: 7, losses: 4 } },
    home: { team: team("BOS"), record: { wins: 9, losses: 3 } },
    markets: {
      spread: { away: side(homeSpread === null ? null : -homeSpread), home: side(homeSpread) },
      moneyline: { away: side(null, 164), home: side(null, -192) },
      total: { over: side(total), under: side(total) },
    },
  };
}

describe("broadcastMarketPills", () => {
  it("offers the favourite spread, the favourite moneyline, and the over", () => {
    const pills = broadcastMarketPills("nba", matchup(-4.5));
    expect(pills.map((pill) => [pill.name, pill.label, pill.leg.id])).toEqual([
      ["Spread", "NYK +4.5 / BOS -4.5", "nyk-bos:spread:home"],
      ["Moneyline", "NYK +164 / BOS -192", "nyk-bos:moneyline:home"],
      ["Total", "O/U 220", "nyk-bos:total:over"],
    ]);
  });

  it("leaves a missing spread and total off the card", () => {
    const pills = broadcastMarketPills("nba", matchup(null, null));
    expect(pills.map((pill) => pill.name)).toEqual(["Moneyline"]);
  });
});
