import { describe, expect, it } from "vitest";
import { clubShareSplit, sampleTotals, scoringShare, shareBreakdown, threesUnrecorded } from "./scoringShare";

const players = [
  { id: "a", name: "Alpha", points: 28 },
  { id: "b", name: "Bravo", points: 22 },
  { id: "c", name: "Charlie", points: 18 },
  { id: "d", name: "Delta", points: 12 },
  { id: "e", name: "Echo", points: 10 },
  { id: "f", name: "Foxtrot", points: 6 },
  { id: "g", name: "Golf", points: 4 },
];

describe("scoringShare", () => {
  it("names the biggest shares and folds the rest into one bar", () => {
    const rows = scoringShare(players, 3);
    expect(rows.map((row) => row.name)).toEqual(["Alpha", "Bravo", "Charlie", "The rest"]);
    expect(rows.find((row) => row.id === null)?.share).toBeGreaterThan(0);
    expect(rows.reduce((sum, row) => sum + row.share, 0)).toBe(100);
  });

  it("leaves the rest bar out when everyone is named", () => {
    const rows = scoringShare(players.slice(0, 2), 5);
    expect(rows.map((row) => row.id)).toEqual(["a", "b"]);
    expect(rows.reduce((sum, row) => sum + row.share, 0)).toBe(100);
  });

  it("breaks a tie by name and ignores a player with no points", () => {
    const rows = scoringShare(
      [
        { id: "z", name: "Zed", points: 10 },
        { id: "a", name: "Ann", points: 10 },
        { id: "o", name: "Out", points: 0 },
      ],
      5,
    );
    expect(rows.map((row) => row.name)).toEqual(["Ann", "Zed"]);
    expect(rows.every((row) => row.share === 50)).toBe(true);
  });

  it("returns nothing when the team has no points", () => {
    expect(scoringShare([{ id: "a", name: "Ann", points: 0 }])).toEqual([]);
  });

  it("keeps the chosen player named when he ranks outside the top shares", () => {
    const rows = scoringShare(players, 5, "g");
    expect(rows.map((row) => row.name)).toEqual(["Alpha", "Bravo", "Charlie", "Delta", "Echo", "Golf", "The rest"]);
    expect(rows.find((row) => row.id === null)?.share).toBe(6);
    expect(rows.reduce((sum, row) => sum + row.share, 0)).toBe(100);
  });

  it("does not name the chosen player twice, and ignores an id that scored nothing", () => {
    expect(scoringShare(players, 5, "a").filter((row) => row.id === "a")).toHaveLength(1);
    expect(scoringShare(players, 5, "missing").map((row) => row.name)).toEqual(scoringShare(players, 5).map((row) => row.name));
  });
});

describe("sampleTotals", () => {
  const line = (pts: number, games: number) => ({ averages: { pts, reb: pts / 4, ast: pts / 5 }, games });

  it("multiplies the average by his games, so a short stint weighs less than a regular", () => {
    const totals = sampleTotals(
      [
        { id: "a", name: "Regular", line: line(20, 10) },
        { id: "b", name: "Cameo", line: line(20, 2) },
      ],
      "pts",
    );
    expect(totals).toEqual([
      { id: "a", name: "Regular", points: 200 },
      { id: "b", name: "Cameo", points: 40 },
    ]);
    expect(scoringShare(totals).map((row) => row.share)).toEqual([83, 17]);
    expect(sampleTotals([{ id: "a", name: "Regular", line: line(20, 10) }], "reb")[0]?.points).toBe(50);
  });

  it("leaves out a player with no average or no games", () => {
    expect(
      sampleTotals(
        [
          { id: "a", name: "None", line: { averages: null, games: 0 } },
          { id: "b", name: "Zero", line: { averages: { pts: 0, reb: 0, ast: 0 }, games: 0 } },
        ],
        "pts",
      ),
    ).toEqual([]);
  });
});

describe("clubShareSplit", () => {
  const packed = [
    { id: "a", name: "Ann", pts: 20, reb: 4, ast: 2, fg3m: 3 },
    { id: "b", name: "Ben", pts: 8, reb: 2, ast: 1, fg3m: 0 },
    { id: "c", name: "Cal", pts: 6, reb: 1, ast: 0, fg3m: null },
  ];

  it("leaves a missing three out of the split and keeps a made zero", () => {
    expect(clubShareSplit(packed, "fg3")).toEqual([
      { id: "a", name: "Ann", points: 3 },
      { id: "b", name: "Ben", points: 0 },
    ]);
    expect(threesUnrecorded(packed)).toBe(false);
    expect(threesUnrecorded(packed.map((player) => ({ ...player, fg3m: null })))).toBe(true);
  });

  it("cannot draw a 0% row for a player who is absent from the packed sample", () => {
    const rows = shareBreakdown(clubShareSplit(packed, "pts"));
    expect(rows.map((row) => row.id)).not.toContain("missed");
    expect(rows.every((row) => row.share > 0)).toBe(true);
    expect(rows.find((row) => row.name === "Missed")).toBeUndefined();
  });

  const club = [
    { id: "a", name: "Ann", pts: 60, reb: 1, ast: 1, fg3m: 12 },
    { id: "b", name: "Ben", pts: 50, reb: 1, ast: 1, fg3m: 10 },
    { id: "c", name: "Cal", pts: 40, reb: 1, ast: 1, fg3m: 8 },
    { id: "d", name: "Dee", pts: 30, reb: 1, ast: 1, fg3m: 6 },
    { id: "e", name: "Eve", pts: 20, reb: 1, ast: 1, fg3m: 4 },
    { id: "f", name: "Fay", pts: 10, reb: 1, ast: 1, fg3m: 2 },
    { id: "g", name: "Gus", pts: 8, reb: 1, ast: 1, fg3m: null },
    { id: "h", name: "Hal", pts: 6, reb: 1, ast: 1, fg3m: 0 },
  ];

  it("names the five biggest point shares and folds everyone else into The rest", () => {
    const rows = shareBreakdown(clubShareSplit(club, "pts"));
    expect(rows.map((row) => row.name)).toEqual(["Ann", "Ben", "Cal", "Dee", "Eve", "The rest"]);
    expect(rows.find((row) => row.id === null)?.total).toBe(10 + 8 + 6);
    expect(rows.reduce((sum, row) => sum + row.share, 0)).toBe(100);
  });

  it("draws 3PM from saved makes, leaves a missing three and a made zero out, and folds the sixth maker into The rest", () => {
    const rows = shareBreakdown(clubShareSplit(club, "fg3"));
    expect(rows.map((row) => row.name)).toEqual(["Ann", "Ben", "Cal", "Dee", "Eve", "The rest"]);
    expect(rows.find((row) => row.id === null)?.total).toBe(2);
    expect(rows.map((row) => row.id)).not.toContain("g");
    expect(rows.map((row) => row.id)).not.toContain("h");
    expect(rows.reduce((sum, row) => sum + row.share, 0)).toBe(100);
  });

  it("leaves the 3PM split empty when no box recorded a three", () => {
    const blank = club.map((player) => ({ ...player, fg3m: null }));
    expect(threesUnrecorded(blank)).toBe(true);
    expect(clubShareSplit(blank, "fg3")).toEqual([]);
  });
});

describe("shareBreakdown", () => {
  it("adds each row's total, with the rest summed, and the shares still add to 100", () => {
    const rows = shareBreakdown(players, 3);
    expect(rows.map((row) => row.total)).toEqual([28, 22, 18, 32]);
    expect(rows.reduce((sum, row) => sum + row.share, 0)).toBe(100);
  });

  it("keeps the chosen player's total out of the rest", () => {
    const rows = shareBreakdown(players, 5, "g");
    expect(rows.find((row) => row.id === "g")?.total).toBe(4);
    expect(rows.find((row) => row.id === null)?.total).toBe(6);
  });
});
