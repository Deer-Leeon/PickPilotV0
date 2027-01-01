import { describe, expect, it } from "vitest";
import { propWindowGames, propWindowName, propWindows, type PropWindowGame } from "./propWindows";

function game(opponentAbbr: string, pts: number): PropWindowGame {
  return { opponentAbbr, pts, reb: 0, ast: 0, threes: 0 };
}

const current = [
  game("NYK", 10),
  game("MIA", 20),
  game("NYK", 30),
  game("BOS", 10),
  game("NYK", 40),
  game("PHI", 20),
  game("NYK", 30),
  game("CHI", 10),
  game("NYK", 20),
  game("DET", 30),
  game("NYK", 40),
  game("MIL", 15),
];

const prior = [game("NYK", 8), game("BOS", 12)];

describe("propWindowGames", () => {
  it("keeps last 5, last 10 and the season inside this season", () => {
    expect(propWindowGames(current, prior, "NYK", "l5").map((item) => item.pts)).toEqual([10, 20, 30, 40, 15]);
    expect(propWindowGames(current, prior, "NYK", "l10")).toHaveLength(10);
    expect(propWindowGames(current, prior, "NYK", "season")).toEqual(current);
    expect(propWindowGames(current, prior, "NYK", "prior")).toEqual(prior);
  });

  it("takes head to head from both seasons, oldest first, against tonight's opponent", () => {
    expect(propWindowGames(current, prior, "NYK", "h2h").map((item) => item.pts)).toEqual([8, 10, 30, 40, 30, 20, 40]);
    expect(propWindowGames(current, prior, "SAS", "h2h")).toEqual([]);
  });
});

describe("propWindows", () => {
  const figures = propWindows(current, [], "NYK", "PTS", 15);

  it("lists the windows in row order", () => {
    expect(figures.map((figure) => figure.window)).toEqual(["l5", "l10", "season", "prior", "h2h"]);
    expect(figures.map((figure) => figure.label)).toEqual(["L5", "L10", "Season", "25/26", "H2H"]);
  });

  it("leaves a push out of the rate, and says nothing below five decided games", () => {
    const l5 = figures.find((figure) => figure.window === "l5")!;
    expect(l5.hits).toBe(3);
    expect(l5.total).toBe(4);
    expect(l5.rate).toBeNull();
    expect(l5.games).toHaveLength(5);

    const season = figures.find((figure) => figure.window === "season")!;
    expect(season.total).toBeGreaterThanOrEqual(5);
    expect(season.rate).toBe(season.hits / season.total);
  });

  it("never calls an empty window 0%", () => {
    const empty = propWindows(current, [], "SAS", "PTS", 15).find((figure) => figure.window === "h2h")!;
    expect(empty.games).toEqual([]);
    expect(empty.rate).toBeNull();
    expect(empty.total).toBe(0);
  });

  it("names a rate, a short sample, and an empty window differently", () => {
    const l5 = figures.find((figure) => figure.window === "l5")!;
    const season = figures.find((figure) => figure.window === "season")!;
    expect(propWindowName("l5", l5.rate, l5.games.length)).toBe("last 5");
    expect(propWindowName("season", season.rate, season.games.length)).toBe(`this season, ${Math.round((season.rate ?? 0) * 100)}%`);
    expect(propWindowName("h2h", null, 0)).toBe("head to head, no matching games");
    expect(propWindowName("prior", null, 0)).toBe("last season, no matching games");
  });

  it("takes head to head from 2024-25 as well, oldest first", () => {
    const older = [game("NYK", 6)];
    expect(propWindowGames(current, prior, "NYK", "h2h", older).map((item) => item.pts)).toEqual([6, 8, 10, 30, 40, 30, 20, 40]);
  });
});
