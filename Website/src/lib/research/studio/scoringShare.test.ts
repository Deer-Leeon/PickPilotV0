import { describe, expect, it } from "vitest";
import { scoringShare } from "./scoringShare";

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
});
