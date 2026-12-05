import { describe, expect, it } from "vitest";
import { averageLine, matchupSamples, type SampleGame } from "./matchupSamples";

function game(opponentAbbr: string, pts: number, reb = 4, ast = 3): SampleGame {
  return { opponentAbbr, pts, reb, ast };
}

describe("averageLine", () => {
  it("is null for no games, never a zero line", () => {
    expect(averageLine([])).toEqual({ averages: null, games: 0 });
  });

  it("rounds the mean to one decimal", () => {
    expect(averageLine([game("BOS", 10), game("BOS", 10), game("BOS", 11)]).averages).toEqual({ pts: 10.3, reb: 4, ast: 3 });
  });
});

describe("matchupSamples", () => {
  const prior = Array.from({ length: 30 }, (_, index) => game(index === 5 || index === 20 ? "BOS" : "MIA", 10 + (index % 3)));
  const current = Array.from({ length: 12 }, (_, index) => game(index === 0 ? "BOS" : "NYK", 20 + index));

  const samples = matchupSamples(current, prior, "BOS");

  it("keeps last 5 and last 10 inside this season", () => {
    expect(samples.l5).toEqual(averageLine(current.slice(-5)));
    expect(samples.l10).toEqual(averageLine(current.slice(-10)));
    expect(samples.season).toEqual(averageLine(current));
  });

  it("takes last 20 from the end of last season when this season is shorter", () => {
    const played = [...prior, ...current];
    expect(samples.l20).toEqual(averageLine(played.slice(-20)));
    expect(samples.l20.games).toBe(20);
    expect(samples.l20.averages).not.toEqual(samples.season.averages);
  });

  it("counts every game against tonight's opponent, and leaves a player with none blank", () => {
    expect(samples.h2h.games).toBe(3);
    expect(samples.h2h.averages).not.toBeNull();
    expect(matchupSamples(current, prior, "DEN").h2h).toEqual({ averages: null, games: 0 });
  });

  it("uses a short log as it is, without padding", () => {
    const short = [game("NYK", 8), game("NYK", 12), game("NYK", 10)];
    expect(matchupSamples(short, [], "BOS").l5).toEqual(averageLine(short));
    expect(matchupSamples([], [], "BOS").season).toEqual({ averages: null, games: 0 });
    expect(matchupSamples(short, prior, "BOS").prior).toEqual(averageLine(prior));
  });
});
