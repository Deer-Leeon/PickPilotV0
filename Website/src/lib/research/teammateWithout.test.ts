import { describe, expect, it } from "vitest";
import { formatWithout, teammateWithout, type TeammateGames } from "./teammateWithout";

const DATES = ["11-01", "11-03", "11-05", "11-07", "11-09", "11-11", "11-13"].map((day) => `2026-${day}`);

function mate(name: string, points: readonly (number | null)[]): TeammateGames {
  return {
    id: name.toLowerCase().replace(/ /g, "-"),
    name,
    games: points.flatMap((pts, index) => (pts === null ? [] : [{ date: DATES[index]!, pts }])),
  };
}

describe("teammateWithout", () => {
  it("counts a game he is missing from the box score as one he missed", () => {
    const herro = mate("Tyler Herro", [20, 22, 24, 30, 28, 26, 25]);
    const split = teammateWithout({ teamDates: DATES, hisPlayedDates: DATES.slice(0, 3), teammates: [herro] });
    expect(split).toEqual({ playerId: "tyler-herro", playerName: "Tyler Herro", together: 22, togetherGames: 3, without: 27.25, withoutGames: 4 });
  });

  it("needs three games on each side", () => {
    const herro = mate("Tyler Herro", [20, 22, 24, 30, 28, 26, 25]);
    expect(teammateWithout({ teamDates: DATES, hisPlayedDates: DATES.slice(0, 2), teammates: [herro] })).toBeNull();
    expect(teammateWithout({ teamDates: DATES, hisPlayedDates: DATES.slice(0, 5), teammates: [herro] })).toBeNull();
  });

  it("names the leading scorer, not the biggest change", () => {
    const star = mate("Tyler Herro", [25, 25, 25, 24, 24, 24, 24]);
    const jump = mate("Kel'el Ware", [4, 4, 4, 18, 18, 18, 18]);
    expect(teammateWithout({ teamDates: DATES, hisPlayedDates: DATES.slice(0, 3), teammates: [jump, star] })?.playerName).toBe("Tyler Herro");
  });

  it("only counts his teammate's games he played, and breaks a tie by name", () => {
    const a = mate("Bam Adebayo", [20, 20, 20, null, 20, 20, 20]);
    const b = mate("Andrew Wiggins", [20, 20, 20, 20, 20, 20, null]);
    expect(teammateWithout({ teamDates: DATES, hisPlayedDates: DATES.slice(0, 3), teammates: [a, b] })?.playerName).toBe("Andrew Wiggins");
    expect(teammateWithout({ teamDates: DATES, hisPlayedDates: DATES.slice(0, 3), teammates: [a] })?.withoutGames).toBe(3);
  });

  it("leaves out the club's games from before he joined it", () => {
    const herro = mate("Tyler Herro", [20, 22, 24, 30, 28, 26, 25]);
    const split = teammateWithout({ teamDates: DATES, hisPlayedDates: DATES.slice(2, 5), teammates: [herro], since: DATES[1]! });
    expect(split).toBeNull();
    expect(teammateWithout({ teamDates: DATES, hisPlayedDates: DATES.slice(2, 5), teammates: [herro], since: null })?.withoutGames).toBe(4);
  });

  it("has nothing to compare for a player out all season", () => {
    const herro = mate("Tyler Herro", [20, 22, 24, 30, 28, 26, 25]);
    expect(teammateWithout({ teamDates: DATES, hisPlayedDates: [], teammates: [herro] })).toBeNull();
  });
});

describe("formatWithout", () => {
  it("writes with him, then without him, and the games without", () => {
    expect(formatWithout({ playerId: "tyler-herro", playerName: "Tyler Herro", together: 22.1, togetherGames: 10, without: 21.5, withoutGames: 6 })).toBe(
      "Herro 22.1 to 21.5 points, 6 games without",
    );
  });
});
