import { describe, expect, it } from "vitest";
import { getNbaGameTape, getRealGames } from "@/data/repository";
import { nbaGameLive } from "./nbaGameLive";
import { possessionAfterBoard, possessionAt, type PossessionSide } from "./livePossession";
import type { LivePlay } from "./mockupLive";

function play(partial: Partial<LivePlay> & Pick<LivePlay, "order" | "text" | "type">): LivePlay {
  return {
    homeScore: 0,
    awayScore: 0,
    period: 1,
    clock: "12:00",
    scoring: false,
    shooting: false,
    scoreValue: 0,
    pointsAttempted: null,
    team: null,
    x: null,
    y: null,
    names: [],
    ...partial,
  };
}

function holder(plays: LivePlay[], order: number | null = null): PossessionSide | null {
  return possessionAt(plays, order, "SAS", "BKN");
}

describe("possessionAt", () => {
  it("follows the jump-ball winner, a made shot, a miss and a rebound", () => {
    const plays = [
      play({
        order: 4,
        type: "Jumpball",
        text: "Victor Wembanyama vs. Day'Ron Sharpe (Julian Champagnie gains possession)",
        team: "SAS",
        names: ["Victor Wembanyama", "Day'Ron Sharpe", "Julian Champagnie"],
      }),
      play({ order: 12, type: "Defensive Rebound", text: "Julius Randle defensive rebound", team: "BKN", names: ["Julius Randle"] }),
      play({ order: 13, type: "Jump Shot", text: "Danny Wolf makes 24-foot three point jumper", team: "BKN", scoring: true, shooting: true, scoreValue: 3, names: ["Danny Wolf"] }),
      play({ order: 15, type: "Pullup Jump Shot", text: "Stephon Castle misses 18-foot pullup jump shot", team: "SAS", shooting: true, names: ["Stephon Castle"] }),
      play({ order: 16, type: "Defensive Rebound", text: "Julius Randle defensive rebound", team: "BKN", names: ["Julius Randle"] }),
    ];
    expect(holder(plays, 4)).toBe("away");
    expect(holder(plays, 12)).toBe("home");
    expect(holder(plays, 13)).toBe("away");
    expect(holder(plays, 15)).toBe("away");
    expect(holder(plays, 16)).toBe("home");
  });

  it("keeps the ball through a timeout and gives it up on a turnover or the last free throw", () => {
    const plays = [
      play({ order: 1, type: "Jump Shot", text: "makes layup", team: "SAS", scoring: true, shooting: true, scoreValue: 2 }),
      play({ order: 2, type: "Full Timeout", text: "Spurs Full timeout", team: "SAS" }),
      play({ order: 3, type: "Lost Ball Turnover", text: "lost ball", team: "BKN" }),
      play({ order: 4, type: "Free Throw - 1 of 2", text: "misses free throw 1 of 2", team: "SAS", shooting: true }),
      play({ order: 5, type: "Free Throw - 2 of 2", text: "makes free throw 2 of 2", team: "SAS", scoring: true, shooting: true, scoreValue: 1 }),
    ];
    expect(holder(plays, 1)).toBe("home");
    expect(holder(plays, 2)).toBe("home");
    expect(holder(plays, 3)).toBe("away");
    expect(holder(plays, 4)).toBe("away");
    expect(holder(plays, 5)).toBe("home");
  });

  it("gives the ball away on a traveling call", () => {
    const plays = [
      play({ order: 1, type: "Jump Shot", text: "makes layup", team: "SAS", scoring: true, shooting: true, scoreValue: 2 }),
      play({ order: 2, type: "Traveling", text: "Andrew Wiggins traveling turnover", team: "BKN" }),
    ];
    expect(holder(plays, 1)).toBe("home");
    expect(holder(plays, 2)).toBe("away");
  });

  it("gives the ball away on a bad-pass turnover whose type is split across lines", () => {
    const plays = [
      play({ order: 1, type: "Jump Shot", text: "makes layup", team: "SAS", scoring: true, shooting: true, scoreValue: 2 }),
      play({ order: 2, type: "Bad Pass\nTurnover", text: "bad pass turnover", team: "BKN" }),
    ];
    expect(holder(plays, 2)).toBe("away");
  });

  it("stays unknown when the tape never names a club", () => {
    expect(holder([play({ order: 1, type: "End Period", text: "End of the 1st Quarter" })])).toBeNull();
  });

  it("reads the SAS–BKN tip as the Spurs", async () => {
    const game = (await getRealGames("nba")).find((row) => row.date === "2026-12-23" && row.id === "sas-bkn");
    const tape = await getNbaGameTape("2026-12-23", "sas-bkn");
    if (!game || !tape) throw new Error("The SAS–BKN seed final or tape is missing.");
    const row = nbaGameLive(game, tape.plays, null);
    const tip = row?.plays?.[0]?.order ?? null;
    expect(possessionAt(row?.plays ?? [], tip, "SAS", "BKN")).toBe("away");
  });
});

describe("possessionAfterBoard", () => {
  it("keeps the tape club when the scoreboard is not ahead", () => {
    const plays = [
      play({ order: 1, type: "Jump Shot", text: "makes layup", team: "SAS", scoring: true, shooting: true, scoreValue: 2, awayScore: 2, homeScore: 0 }),
    ];
    expect(possessionAfterBoard(plays, { away: 2, home: 0 }, "SAS", "BKN")).toBe("home");
    expect(possessionAfterBoard(plays, { away: 2, home: 0 }, "SAS", "BKN")).toBe(possessionAt(plays, null, "SAS", "BKN"));
  });

  it("gives the ball to the other club when the board is ahead by a basket", () => {
    const plays = [
      play({ order: 1, type: "Jump Shot", text: "makes layup", team: "SAS", scoring: true, shooting: true, scoreValue: 2, awayScore: 2, homeScore: 0 }),
    ];
    expect(possessionAfterBoard(plays, { away: 2, home: 3 }, "SAS", "BKN")).toBe("away");
    expect(possessionAfterBoard(plays, { away: 4, home: 0 }, "SAS", "BKN")).toBe("home");
  });

  it("keeps a one-point board gain with the club at the line, unless that point finished the trip", () => {
    const plays = [
      play({ order: 1, type: "Jump Shot", text: "makes layup", team: "SAS", scoring: true, shooting: true, scoreValue: 2, awayScore: 2, homeScore: 0 }),
    ];
    expect(possessionAfterBoard(plays, { away: 3, home: 0 }, "SAS", "BKN")).toBe("away");
    const trip = [
      play({ order: 1, type: "Jump Shot", text: "makes layup", team: "SAS", scoring: true, shooting: true, scoreValue: 2, awayScore: 2, homeScore: 0 }),
      play({
        order: 2,
        type: "Free Throw - 1 of 2",
        text: "makes free throw 1 of 2",
        team: "BKN",
        scoring: true,
        shooting: true,
        scoreValue: 1,
        awayScore: 2,
        homeScore: 1,
      }),
    ];
    expect(possessionAfterBoard(trip, { away: 2, home: 1 }, "SAS", "BKN")).toBe("home");
    expect(possessionAfterBoard(trip, { away: 2, home: 2 }, "SAS", "BKN")).toBe("away");
  });
});
