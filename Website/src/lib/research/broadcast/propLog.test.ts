import { describe, expect, it } from "vitest";
import type { OppRanks } from "@/data/types";
import { defaultBroadcastPlayer, opponentPropRank, propLogBars, sliceAverage, summarizePropLog, type PropLogGame } from "./propLog";

function game(id: string, date: string, reb: number, ast: number, pts = 10): PropLogGame {
  return { id, date, pts, reb, ast, threes: 1 };
}

const ranks = {
  dvp: 8,
  pnr: 8,
  defRtg: 4,
  pace: 12,
  iso: 9,
  transition: 9,
  ftRate: 9,
  rebAllowed: 11,
  zoneAtb3: 3,
  zoneRim: 6,
  paintPts: 7,
  pullUp: 10,
  catchShoot: 10,
  corner3: 10,
} satisfies OppRanks;

describe("defaultBroadcastPlayer", () => {
  it("picks the best featured grade and keeps slate order on a tie", () => {
    const players = [
      { id: "a", grade: "B" as const },
      { id: "b", grade: "A" as const },
      { id: "c", grade: "A" as const },
      { id: "d", grade: null },
    ];
    expect(defaultBroadcastPlayer(players)).toBe("b");
  });

  it("falls back to the first player when nobody has a grade", () => {
    expect(defaultBroadcastPlayer([{ id: "a", grade: null }])).toBe("a");
    expect(defaultBroadcastPlayer([])).toBeNull();
  });
});

describe("opponentPropRank", () => {
  it("uses the existing rebound, defense, or three-point rank", () => {
    expect(opponentPropRank("RA", ranks)).toEqual({ rank: 11, label: "REB" });
    expect(opponentPropRank("PTS", ranks)).toEqual({ rank: 4, label: "DEF" });
    expect(opponentPropRank("3PM", ranks)).toEqual({ rank: 3, label: "3PM" });
    expect(opponentPropRank("AST", ranks)).toBeNull();
    expect(opponentPropRank("DD", ranks)).toBeNull();
  });
});

describe("propLogBars", () => {
  const log = [
    game("1", "2026-11-08", 4, 2),
    game("2", "2026-11-10", 9, 5),
    game("3", "2026-11-12", 9, 6),
  ];

  it("stacks rebound and assist parts and treats a push as a miss", () => {
    const bars = propLogBars(log, "RA", 14, "season");
    expect(bars.map((bar) => bar.label)).toEqual(["8", "10", "12"]);
    expect(bars[1]).toMatchObject({
      total: 14,
      hit: false,
      parts: [
        { key: "reb", value: 9 },
        { key: "ast", value: 5 },
      ],
    });
    expect(bars[2]?.hit).toBe(true);
  });

  it("labels a game by its opponent and falls back to the date", () => {
    const away = game("1", "2026-11-08", 4, 2);
    away.opp = "BOS";
    away.isHome = false;
    const unlabeled = game("2", "2026-11-10", 9, 5);
    const bars = propLogBars([away, unlabeled], "PTS", 9, "season");
    expect(bars[0]?.matchup).toBe("@ BOS");
    expect(bars[1]?.matchup).toBe("10");
  });

  it("averages the slice and leaves an empty slice blank", () => {
    expect(sliceAverage([10, 20])).toBe(15);
    expect(sliceAverage([])).toBeNull();
  });

  it("summarizes the season, the recent windows, and the range", () => {
    const season = [10, 20, 30, 40, 50, 60].map((pts, index) => game(String(index + 1), `2026-11-${String(index + 1).padStart(2, "0")}`, 1, 1, pts));
    expect(summarizePropLog(season, "PTS", 28.5)).toEqual({ seasonAvg: 35, l10Avg: 35, l5Avg: 40, min: 10, max: 60 });
    const short = [game("1", "2026-11-01", 1, 1, 4), game("2", "2026-11-03", 1, 1, 8)];
    expect(summarizePropLog(short, "PTS", 5)).toEqual({ seasonAvg: 6, l10Avg: 6, l5Avg: 6, min: 4, max: 8 });
    expect(summarizePropLog([], "PTS", 10)).toEqual({ seasonAvg: null, l10Avg: null, l5Avg: null, min: null, max: null });
  });

  it("keeps only the last games in a short window", () => {
    expect(propLogBars(log, "PTS", 9, "l5").map((bar) => bar.id)).toEqual(["1", "2", "3"]);
    expect(propLogBars([...log, game("4", "2026-11-14", 1, 1), game("5", "2026-11-16", 1, 1), game("6", "2026-11-18", 1, 1)], "PTS", 9, "l5").map((bar) => bar.id)).toEqual(["2", "3", "4", "5", "6"]);
  });
});
