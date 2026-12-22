import { describe, expect, it } from "vitest";
import type { Game, GameMarkets, Team } from "@/data/types";
import { noVig, winPercents } from "@/lib/research/odds";
import { gameWinPredictor, winPredictor, type MockupWin } from "./mockupWin";

const team = (id: string): Team =>
  ({ id, leagueId: "nba", abbr: id.toUpperCase(), city: "", nickname: id, fullName: id, color: "#000000", logoKey: id, venue: null }) as Team;

const line = (away: number, home: number, side: MockupWin["side"]): MockupWin => ({
  playerId: "p1",
  away: { team: team("sas"), price: away },
  home: { team: team("bos"), price: home },
  side,
  gameDate: "2026-12-19",
});

describe("winPredictor", () => {
  it("gives both chances to a tenth, adding to 100.0", () => {
    const reading = winPredictor(line(150, -180, "away"))!;
    expect(reading.away.percent).toBe(38.4);
    expect(reading.home.percent).toBe(61.6);
    expect(reading.away.share + reading.home.share).toBeCloseTo(1);
    expect(reading.away.price).toBe(150);
  });

  it("speaks for his club, then the favourite", () => {
    expect(winPredictor(line(150, -180, "away"))?.focus).toBe("away");
    expect(winPredictor(line(150, -180, null))?.focus).toBe("home");
    expect(winPredictor(line(-110, -110, null))?.focus).toBe("away");
  });

  it("is null when a price is missing or 0", () => {
    expect(winPredictor({ ...line(150, -180, "away"), home: null })).toBeNull();
    expect(winPredictor(line(0, -180, "away"))).toBeNull();
  });
});

describe("gameWinPredictor", () => {
  const side = (price: number): GameMarkets["moneyline"]["away"] => ({ line: null, price, book: "DK", isBest: false });
  const game = (away: number | null, home = -180): Game =>
    ({
      id: "sas-bos",
      date: "2026-12-19",
      away: { team: team("sas") },
      home: { team: team("bos") },
      markets: away === null ? null : ({ moneyline: { away: side(away), home: side(home) } } as GameMarkets),
    }) as Game;

  it("reads the game's moneyline with the vig out, the same figures as the no-vig odds", () => {
    const reading = gameWinPredictor(game(150))!;
    expect({ away: reading.away.percent, home: reading.home.percent }).toEqual(winPercents(noVig(150, -180)!));
    expect(reading.away.team.id).toBe("sas");
    expect(reading.home.price).toBe(-180);
  });

  it("speaks for the favourite, since a game has no side", () => {
    expect(gameWinPredictor(game(150))?.focus).toBe("home");
    expect(gameWinPredictor(game(-200, 170))?.focus).toBe("away");
  });

  it("is null with no markets or a price of 0", () => {
    expect(gameWinPredictor(game(null))).toBeNull();
    expect(gameWinPredictor(game(0))).toBeNull();
    expect(gameWinPredictor(game(150, 0))).toBeNull();
  });
});
