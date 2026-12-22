import { describe, expect, it } from "vitest";
import { sampleTotals, scoringShare, shareBreakdown } from "./scoringShare";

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
