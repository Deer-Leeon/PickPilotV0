import { describe, expect, it } from "vitest";
import type { OppRanks } from "@/data/types";
import { clearDots, compareEdgeRows, defaultBroadcastPlayer, edgeGap, edgeGapDomain, edgeGapX, edgeHitY, edgeJitter, edgePlotPosition, edgeScore, opponentPropRank, placeEdgeLabels, placeEdgePills, propLogBars, separateFaces, sliceAverage, spreadPoints, summarizePropLog, type PropLogGame } from "./propLog";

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

describe("edgeScore", () => {
  it("puts an A above an F and leaves an empty log out of the average", () => {
    const top = edgeScore("A", 9, 11, 18, 14);
    const bottom = edgeScore("F", 2, 11, 8, 14);
    expect(top).not.toBeNull();
    expect(bottom).not.toBeNull();
    expect(top ?? 0).toBeGreaterThan(bottom ?? 0);
    expect(edgeScore("A", 9, 11, null, 14)).toBeCloseTo((1 + 9 / 11) / 2);
    expect(edgeScore("A", 0, 0, 10, 10)).toBeNull();
  });
});

describe("spreadPoints", () => {
  it("separates stacked nodes and stays put on a second pass", () => {
    const stacked = [
      { id: "b", x: 40, y: 40, gap: 4 },
      { id: "a", x: 40, y: 40, gap: 4 },
    ];
    const spread = spreadPoints(stacked);
    const a = spread.find((node) => node.id === "a");
    const b = spread.find((node) => node.id === "b");
    expect(Math.hypot((a?.x ?? 0) - (b?.x ?? 0), (a?.y ?? 0) - (b?.y ?? 0))).toBeGreaterThanOrEqual(8);
    expect(spreadPoints(spread)).toEqual(spread);
  });
});

describe("placeEdgeLabels", () => {
  it("keeps the first label when the next one would cover it", () => {
    expect(placeEdgeLabels([
      { id: "a", x: 20, y: 20, text: "Hart · 82%" },
      { id: "b", x: 20, y: 20, text: "Brown · 58%" },
    ])).toEqual(["a"]);
  });

  it("puts a label on the left near the right border", () => {
    expect(placeEdgeLabels([
      { id: "a", x: 80, y: 20, text: "Davis · 80%", side: "left" },
      { id: "b", x: 80, y: 40, text: "Hart · 82%", side: "right" },
    ])).toEqual(["a", "b"]);
  });
});

describe("edgeGap", () => {
  it("subtracts the line and leaves an empty log out", () => {
    expect(edgeGap(18, 14.5)).toBeCloseTo(3.5);
    expect(edgeGap(null, 14.5)).toBeNull();
    const domain = edgeGapDomain([1.2, 4.5]);
    expect(domain.min).toBeLessThan(0);
    expect(domain.max).toBeGreaterThan(4.5);
    expect(edgeGapX(0, domain)).toBeGreaterThan(edgeGapX(domain.min, domain));
    expect(edgeHitY(0.9)).toBeLessThan(edgeHitY(0.45));
  });
});

describe("edgeJitter", () => {
  it("stays inside the cap and repeats for the same id", () => {
    const once = edgeJitter("anthony-davis");
    expect(edgeJitter("anthony-davis")).toEqual(once);
    expect(Math.abs(once.x)).toBeLessThanOrEqual(1.8);
    expect(Math.abs(once.y)).toBeLessThanOrEqual(1.5);
    expect(edgeJitter("josh-hart")).not.toEqual(once);
  });
});

describe("separateFaces", () => {
  it("keeps headshot centers at least 44px apart", () => {
    const bounds = { width: 400, height: 400, pad: 12 };
    const spread = separateFaces([
      { id: "b", x: 100, y: 100 },
      { id: "a", x: 100, y: 100 },
    ], bounds);
    const a = spread.find((node) => node.id === "a");
    const b = spread.find((node) => node.id === "b");
    expect(Math.hypot((a?.x ?? 0) - (b?.x ?? 0), (a?.y ?? 0) - (b?.y ?? 0))).toBeGreaterThanOrEqual(44);
    expect(separateFaces(spread, bounds)).toEqual(spread);
  });
});

describe("clearDots", () => {
  it("pushes a dot off a face and leaves a clear dot where it is", () => {
    const bounds = { width: 400, height: 400, pad: 12 };
    const cleared = clearDots(
      [{ id: "on", x: 100, y: 100 }, { id: "far", x: 200, y: 200 }],
      [{ id: "face", x: 100, y: 100 }],
      bounds,
    );
    const on = cleared.find((dot) => dot.id === "on");
    expect(Math.hypot((on?.x ?? 0) - 100, (on?.y ?? 0) - 100)).toBeGreaterThanOrEqual(24);
    expect(cleared.find((dot) => dot.id === "far")).toEqual({ id: "far", x: 200, y: 200 });
  });
});

describe("placeEdgePills", () => {
  const bounds = { width: 500, height: 300 };
  const face = { id: "a", x: 200, y: 100 };

  it("uses the right slot, then the left slot when the right one is blocked", () => {
    expect(placeEdgePills([face], [face], [], bounds)).toEqual([{ id: "a", left: 220, top: 100 }]);
    expect(placeEdgePills([face], [face], [{ id: "dot", x: 250, y: 110 }], bounds)).toEqual([{ id: "a", left: 84, top: 100 }]);
  });
});

describe("compareEdgeRows", () => {
  const row = (name: string, rate: number, grade: "A" | "C") => ({ name, line: 10, grade, rate });

  it("opens with the highest hit rate, then the best grade", () => {
    const high = row("Davis", 0.82, "C");
    const low = row("Bench", 0.55, "A");
    expect(compareEdgeRows(high, low, "rate", true)).toBeLessThan(0);
    const better = row("Zed", 0.75, "A");
    const worse = row("Amy", 0.75, "C");
    expect(compareEdgeRows(better, worse, "rate", true)).toBeLessThan(0);
  });
});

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

describe("edgePlotPosition", () => {
  it("puts a better grade further right and a higher rate further up", () => {
    const low = edgePlotPosition("ada", "C", 6, 11);
    const high = edgePlotPosition("ada", "A", 9, 11);
    expect(low && high && high.x > low.x).toBe(true);
    expect(low && high && high.y < low.y).toBe(true);
    expect(high?.rate).toBeCloseTo(9 / 11);
  });

  it("draws a rate under 50% on the same edge as 50% without changing the rate", () => {
    const under = edgePlotPosition("mia", "D", 2, 11);
    const line = edgePlotPosition("mia", "D", 5, 10);
    expect(under?.y).toBe(line?.y);
    expect(under?.rate).toBeCloseTo(2 / 11);
  });

  it("nudges two players who share a grade and a rate", () => {
    const one = edgePlotPosition("josh-hart", "A", 9, 11);
    const two = edgePlotPosition("ty-jerome", "A", 9, 11);
    expect(one && two && (one.x !== two.x || one.y !== two.y)).toBe(true);
  });

  it("leaves out a sample with no games", () => {
    expect(edgePlotPosition("ada", "A", 0, 0)).toBeNull();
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
