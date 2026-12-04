import { describe, expect, it } from "vitest";
import { logHeadline, logWindow } from "./logHeadline";

describe("chart headline", () => {
  it("summarizes the season and the last five games against the line", () => {
    const values = [10, 20, 30, 10, 20, 30];
    expect(logWindow([], 15, null)).toBeNull();
    expect(logWindow(values, 15, null)).toMatchObject({ hits: 4, total: 6, avg: 20 });
    expect(logWindow(values, 15, 5)).toMatchObject({ hits: 4, total: 5, avg: 22 });
  });

  it("writes the chart headline from the games in the window, leaving a push out of the count", () => {
    const tenGames = [30, 25, 31, 29, 27, 33, 22, 30, 30.5, 28];
    expect(logHeadline(logWindow(tenGames, 28.5, 10), 28.5, "PTS", "l10")).toBe("6 of 10 games over 28.5 points · last 10 · average 28.6");
    expect(logHeadline(logWindow([29, 28, 27], 28, 10), 28, "PTS", "l10")).toBe("1 of 2 games over 28 points · last 3 · average 28.0");
    expect(logHeadline(logWindow([16, 12, 18], 14.5, 10), 14.5, "RA", "l10")).toBe("2 of 3 games over 14.5 rebounds + assists · last 3 · average 15.3");
    expect(logHeadline(logWindow([16, 12, 18], 14.5, null), 14.5, "RA", "season")).toBe("2 of 3 games over 14.5 rebounds + assists · this season · average 15.3");
    expect(logHeadline(logWindow([4], 2.5, 5), 2.5, "3PM", "l5")).toBe("1 of 1 game over 2.5 made threes · last 1 · average 4.0");
  });

  it("reads a double-double without an average, and an empty sample as no matching games", () => {
    expect(logHeadline(logWindow([1, 0, 1, 1, 0], 0.5, 5), 0.5, "DD", "l5")).toBe("3 of 5 games with a double-double · last 5");
    expect(logHeadline(logWindow([], 28.5, 10), 28.5, "PTS", "l10")).toBe("No matching games");
    expect(logHeadline(null, 28.5, "PTS", "season")).toBe("No matching games");
  });

  it("names the window before filters and counts the filters", () => {
    const filtered = logWindow([16, 12, 18, 20, 15, 11], 14.5, null);
    expect(logHeadline(filtered, 14.5, "RA", "l10", { windowGames: 10, filterCount: 2 })).toBe(
      "4 of 6 games over 14.5 rebounds + assists · last 10 · 2 filters · average 15.3",
    );
    expect(logHeadline(filtered, 14.5, "RA", "season", { windowGames: 11, filterCount: 1 })).toBe(
      "4 of 6 games over 14.5 rebounds + assists · this season · 1 filter · average 15.3",
    );
    expect(logHeadline(logWindow([1, 0], 0.5, null), 0.5, "DD", "l5", { windowGames: 5, filterCount: 1 })).toBe("1 of 2 games with a double-double · last 5 · 1 filter");
    expect(logHeadline(filtered, 14.5, "RA", "l10", { windowGames: 10, filterCount: 0 })).toBe("4 of 6 games over 14.5 rebounds + assists · last 10 · average 15.3");
  });

  it("leads with the player when given one", () => {
    const tenGames = [30, 25, 31, 29, 27, 33, 22, 30, 30.5, 28];
    expect(logHeadline(logWindow(tenGames, 28.5, 10), 28.5, "PTS", "l10", { player: "Jalen Brunson" })).toBe(
      "Jalen Brunson · 6 of 10 games over 28.5 points · last 10 · average 28.6",
    );
    expect(logHeadline(null, 28.5, "PTS", "l10", { player: "Jalen Brunson" })).toBe("Jalen Brunson · no matching games");
  });
});
