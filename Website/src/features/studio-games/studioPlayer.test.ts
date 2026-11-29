import { describe, expect, it } from "vitest";
import type { Grade, PlayerGameLogEntry } from "@/data/types";
import { compareProps, compareRoster, filterRoster, lastTenBars, logWindow, resolvePlayer, seasonMeans, zoneTint, type StudioRosterPlayer } from "./studioPlayer";

const game = (id: string, pts: number): PlayerGameLogEntry =>
  ({ id, date: "2026-11-01", opponentAbbr: "BOS", pts, reb: 2, ast: 3, threes: 1, min: 30 }) as PlayerGameLogEntry;

function row(id: string, name: string, grade: Grade | null, hits: number, sample: number): StudioRosterPlayer {
  return { id, name, position: "PG", teamAbbr: "NYK", headshotKey: null, gameId: "nyk-bos", grade, hits, sample };
}

describe("studio player research", () => {
  it("averages the log and leaves an empty log out", () => {
    expect(seasonMeans([])).toBeNull();
    expect(seasonMeans([game("a", 10), game("b", 20)])).toMatchObject({ pts: 15, reb: 2, ast: 3, min: 30 });
  });

  it("marks a bar a hit only when the game is over the line", () => {
    const bars = lastTenBars([game("a", 10), game("b", 14.5), game("c", 20)], "PTS", 14.5);
    expect(bars.map((bar) => bar.hit)).toEqual([false, false, true]);
  });

  it("sorts the rail by hit rate, then grade, and leaves a missing sample last", () => {
    const roster = [
      row("b", "B Player", "B", 9, 10),
      row("low", "Low A", "A", 5, 10),
      row("high", "High A", "A", 8, 10),
      row("none", "No Grade", null, 10, 10),
      row("empty", "Empty Sample", "A", 0, 0),
    ];
    expect([...roster].sort(compareRoster).map((player) => player.id)).toEqual(["b", "high", "low", "empty", "none"]);
  });

  it("tints a soft defense or a strong zone emerald, and a tough rank amber", () => {
    const field = [30, 50, 70];
    expect(zoneTint(30, 24, field)).toBe("good");
    expect(zoneTint(50, 4, field)).toBe("good");
    expect(zoneTint(30, 4, field)).toBe("tough");
    expect(zoneTint(30, 15, field)).toBe("plain");
  });

  it("sorts a player's props by grade, then hit rate", () => {
    expect(compareProps("A", 0.5, "A-", 0.9)).toBeLessThan(0);
    expect(compareProps("A", 0.8, "A", 0.5)).toBeLessThan(0);
  });

  it("summarizes the season and the last five games against the line", () => {
    const values = [10, 20, 30, 10, 20, 30];
    expect(logWindow([], 15, null)).toBeNull();
    expect(logWindow(values, 15, null)).toMatchObject({ hits: 4, total: 6, avg: 20 });
    expect(logWindow(values, 15, 5)).toMatchObject({ hits: 4, total: 5, avg: 22 });
  });

  it("opens the best stored edge when no player is requested", () => {
    const roster = [row("low", "Low A", "A", 5, 10), row("high", "High A", "A", 8, 10)];
    expect(resolvePlayer(roster, null)).toBe("high");
    expect(resolvePlayer(roster, "low")).toBe("low");
  });

  it("keeps a requested player who is in the filtered list", () => {
    const roster = [
      { id: "a", gameId: "nyk-bos" },
      { id: "b", gameId: "lal-mem" },
    ] as StudioRosterPlayer[];
    expect(resolvePlayer(filterRoster(roster, "lal-mem"), "a")).toBe("b");
    expect(resolvePlayer(filterRoster(roster, null), "a")).toBe("a");
  });
});
