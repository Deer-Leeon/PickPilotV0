import { describe, expect, it } from "vitest";
import { biggestRun, boxGroups, clubLead, nearestPoint, scoringSummary, type LiveRosters } from "./liveSummary";
import type { LiveBoxRow, LiveLeadPoint, LiveRun } from "./mockupLive";

function row(name: string, team: string | null, pts: number): LiveBoxRow {
  return { name, team, pts, fgm: 0, fga: 0, fg3m: 0, fg3a: 0, ftm: 0, fta: 0, reb: 0, ast: 0, tov: 0, stl: 0, blk: 0, min: null, plusMinus: null };
}

describe("scoringSummary", () => {
  it("keeps an unreached period blank and totals to the score on the playhead", () => {
    const periods = [
      { period: 1, label: "Q1", away: 30, home: 25 },
      { period: 2, label: "Q2", away: 10, home: 12 },
      { period: 3, label: "Q3", away: null, home: null },
      { period: 4, label: "Q4", away: null, home: null },
    ];
    const summary = scoringSummary(periods, { away: 40, home: 37 });
    expect(summary.rows).toEqual(periods);
    expect(summary.total).toEqual({ away: 40, home: 37 });
    expect(summary.leader).toBe("away");
  });

  it("names no leader on a tie or a missing score", () => {
    expect(scoringSummary([], { away: 50, home: 50 }).leader).toBeNull();
    expect(scoringSummary([], { away: null, home: 50 }).leader).toBeNull();
    expect(scoringSummary([], { away: 49, home: 50 }).leader).toBe("home");
  });
});

describe("boxGroups", () => {
  const rosters: LiveRosters = {
    away: [
      { name: "Jayson Tatum", starter: true },
      { name: "Neemias Queta", starter: true },
      { name: "Sam Hauser", starter: false },
    ],
    home: [{ name: "Trae Young", starter: true }],
  };

  it("puts the saved starters first, takes the club from the lineup, and benches the rest", () => {
    const rows = [row("Jayson Tatum", "BOS", 10), row("Neemias Queta", "ATL", 4), row("Sam Hauser", "BOS", 6), row("Luka Garza", "BOS", 2), row("Trae Young", "ATL", 12)];
    const groups = boxGroups(rows, rosters, "away", "BOS");
    expect(groups.starters?.map((entry) => [entry.name, entry.team])).toEqual([
      ["Jayson Tatum", "BOS"],
      ["Neemias Queta", "BOS"],
    ]);
    expect(groups.bench.map((entry) => entry.name)).toEqual(["Sam Hauser", "Luka Garza"]);
  });

  it("keeps a starter who is not on the tape yet, with blank figures", () => {
    const groups = boxGroups([row("Jayson Tatum", "BOS", 3)], rosters, "away", "BOS");
    expect(groups.starters?.find((entry) => entry.name === "Neemias Queta")).toMatchObject({ pts: null, reb: null, team: "BOS" });
  });

  it("leaves starters unknown when no lineup was saved", () => {
    const groups = boxGroups([row("Jayson Tatum", "BOS", 3), row("Trae Young", "ATL", 5)], null, "away", "BOS");
    expect(groups.starters).toBeNull();
    expect(groups.bench.map((entry) => entry.name)).toEqual(["Jayson Tatum"]);
  });
});

describe("clubLead", () => {
  const points: LiveLeadPoint[] = [
    { order: 0, elapsed: 0, away: 0, home: 0, margin: 0 },
    { order: 5, elapsed: 30, away: 2, home: 0, margin: 2 },
  ];

  it("keeps the away margin for the away club and turns it for the home club", () => {
    expect(clubLead(points, "away")[1]?.margin).toBe(2);
    expect(clubLead(points, "home")[1]?.margin).toBe(-2);
  });
});

describe("biggestRun", () => {
  const run = (points: number, startOrder: number): LiveRun => ({ team: "BOS", points, label: `${points}-0`, period: 1, startOrder, endOrder: startOrder + 5 });

  it("picks the largest run, the earliest on a tie", () => {
    expect(biggestRun([run(8, 1), run(12, 20), run(12, 40)])?.startOrder).toBe(20);
    expect(biggestRun([])).toBeNull();
  });
});

describe("nearestPoint", () => {
  it("picks the play closest in time", () => {
    const points = [10, 50, 90].map((elapsed, index): LiveLeadPoint => ({ order: index + 1, elapsed, away: 0, home: 0, margin: 0 }));
    expect(nearestPoint(points, 62)?.order).toBe(2);
    expect(nearestPoint(points, 70)?.order).toBe(2);
    expect(nearestPoint([], 5)).toBeNull();
  });
});
