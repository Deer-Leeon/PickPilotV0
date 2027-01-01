import { describe, expect, it } from "vitest";
import type { Game, Team } from "@/data/types";
import { SAMPLE_GAME } from "@/lib/research/knownGame";
import { boardGameId, boardLeg, propLeg } from "./legs";
import { pickCount, slipTitle } from "./slipCopy";

describe("slip legs", () => {
  it("reads the game back from every game-card leg", () => {
    const game = SAMPLE_GAME;
    for (const [market, side] of [
      ["spread", "away"],
      ["moneyline", "home"],
      ["total", "over"],
      ["total", "under"],
    ] as const) {
      const leg = boardLeg("nba", game!, market, side);
      expect(leg && boardGameId(leg.id)).toBe(game!.id);
    }
  });

  it("gives no game for a prop leg or an unknown id", () => {
    const leg = propLeg({ league: "nba", playerId: "jalen-brunson", playerName: "Jalen Brunson", stat: "PTS", line: 26.5, side: "over", price: -110, book: null, matchup: "@ BOS" });
    expect(boardGameId(leg.id)).toBeNull();
    expect(boardGameId("nyk-bos:spread")).toBeNull();
    expect(boardGameId("nyk-bos:alt-spread:away")).toBeNull();
  });

  it("builds the same college game-card legs and reads the college game id back", () => {
    const game = collegeGame();
    for (const [market, side] of [
      ["spread", "away"],
      ["moneyline", "home"],
      ["total", "over"],
      ["total", "under"],
    ] as const) {
      const leg = boardLeg("cbb", game, market, side);
      expect(leg).not.toBeNull();
      expect(leg && boardGameId(leg.id)).toBe(game.id);
      expect(leg?.href).toBe("/cbb/studio/matchup?game=cbb-2514-cbb-127");
    }
    expect(boardLeg("cbb", { ...game, markets: null }, "spread", "away")).toBeNull();
  });

  it("keeps a college prop on the college Players page", () => {
    const leg = propLeg({
      league: "cbb",
      playerId: "cbb-4711255",
      playerName: "Jeremy Fears Jr.",
      stat: "PTS",
      line: 16.5,
      side: "over",
      price: -110,
      book: "FD",
      matchup: "@ MSU",
    });
    expect(boardGameId(leg.id)).toBeNull();
    expect(leg.href).toBe("/cbb/studio/players?player=cbb-4711255&stat=PTS");
  });

  it("counts picks in the slip's wording", () => {
    expect(pickCount(0)).toBe("0 picks");
    expect(pickCount(1)).toBe("1 pick");
    expect(slipTitle(2)).toBe("Research slip · 2 picks");
  });
});

function collegeClub(id: string, abbr: string, nickname: string): Team {
  return { id, leagueId: "cbb", abbr, city: nickname, nickname, fullName: nickname, color: "#000000", logoKey: null, venue: { name: "Arena", city: "Town" } };
}

function collegeGame(): Game {
  return {
    id: "cbb-2514-cbb-127",
    leagueId: "cbb",
    date: "2026-11-02",
    startsAt: "2026-11-02T23:00:00Z",
    status: "final",
    network: "",
    venue: { name: "Arena", city: "Town" },
    away: { team: collegeClub("cbb-2514", "MIA", "Miami"), record: { wins: 0, losses: 1 } },
    home: { team: collegeClub("cbb-127", "MSU", "Michigan State"), record: { wins: 1, losses: 0 }, rank: 6 },
    markets: SAMPLE_GAME.markets ?? null,
  };
}

describe("propLeg on the new stats", () => {
  const base = { league: "nba", playerId: "a", playerName: "A B", side: "over" as const, matchup: "@ BOS" };
  it("words each kind and leaves a pick'em price empty", () => {
    expect(propLeg({ ...base, stat: "Q1REB", line: 1.5, price: 120, book: "FD", milestone: true })).toMatchObject({ id: "prop:a:Q1REB:over:1.5", title: "A B 2+ 1Q REB", price: 120 });
    expect(propLeg({ ...base, stat: "DD", line: 0.5, price: 150, book: "FD" }).title).toBe("A B Double-double");
    expect(propLeg({ ...base, stat: "TOV", line: 2.5, price: 0, book: "PP" })).toMatchObject({ title: "A B More 2.5 TOV", price: null });
  });
});
