import { describe, expect, it } from "vitest";
import type { OppRanks, PlayerGameLogEntry } from "@/data/types";
import { teammateAbsences } from "./signals";

let nextId = 0;

/** A played game at one value for every counting stat, with the given teammates out. */
function game(value: number, out: readonly string[]): PlayerGameLogEntry {
  nextId += 1;
  return {
    id: `g${nextId}`,
    date: "2026-11-01",
    opponentAbbr: "BOS",
    opponentLogoKey: null,
    isHome: true,
    restDays: 1,
    min: 30,
    pts: value,
    reb: value,
    ast: value,
    threes: value,
    fgm: 0,
    fga: 0,
    fg3m: 0,
    fg3a: 0,
    ftm: 0,
    fta: 0,
    pf: 0,
    usg: 20,
    oppRanks: {} as OppRanks,
    teammatesOut: [...out],
    teammatesWith: ["porzingis", "robinson"].filter((id) => !out.includes(id)),
  };
}

const porzingis = { id: "porzingis", playerName: "Kristaps Porzingis" };
const robinson = { id: "robinson", playerName: "Mitchell Robinson" };

describe("teammateAbsences", () => {
  it("names the games without him and the average he posts with him", () => {
    const log = [...Array.from({ length: 4 }, () => game(20, ["porzingis"])), ...Array.from({ length: 4 }, () => game(10, []))];
    expect(teammateAbsences(log, "PTS", [porzingis])).toEqual([
      { id: "porzingis", name: "Porzingis", games: 4, without: 20, together: 10, noun: "points", tone: "good" },
    ]);
  });

  it("keeps a line when the average barely moves", () => {
    const log = [...Array.from({ length: 4 }, () => game(11, ["porzingis"])), ...Array.from({ length: 4 }, () => game(11, []))];
    expect(teammateAbsences(log, "REB", [porzingis])).toEqual([
      { id: "porzingis", name: "Porzingis", games: 4, without: 11, together: 11, noun: "rebounds", tone: null },
    ]);
  });

  it("says nothing when either side has fewer than two games", () => {
    const oneWithout = [game(20, ["porzingis"]), ...Array.from({ length: 4 }, () => game(10, []))];
    const oneWith = [...Array.from({ length: 4 }, () => game(20, ["porzingis"])), game(10, [])];
    const everyGame = Array.from({ length: 8 }, () => game(20, ["porzingis"]));
    expect(teammateAbsences(oneWithout, "PTS", [porzingis])).toEqual([]);
    expect(teammateAbsences(oneWith, "PTS", [porzingis])).toEqual([]);
    expect(teammateAbsences(everyGame, "PTS", [porzingis])).toEqual([]);
  });

  it("keeps injury-list order when two teammates are out", () => {
    const log = [
      game(18, ["robinson"]),
      game(18, ["robinson"]),
      game(12, ["porzingis"]),
      game(12, ["porzingis"]),
      game(8, []),
      game(8, []),
    ];
    const lines = teammateAbsences(log, "AST", [robinson, porzingis]);
    expect(lines.map((line) => line.name)).toEqual(["Robinson", "Porzingis"]);
    expect(lines[0]).toMatchObject({ games: 2, without: 18, together: 10, tone: "good" });
    expect(lines[1]).toMatchObject({ games: 2, without: 12, together: 13, tone: null });
  });

  it("leaves a game outside his tenure off both sides", () => {
    const log = [
      ...Array.from({ length: 4 }, () => game(20, ["porzingis"])),
      ...Array.from({ length: 4 }, () => game(10, [])),
      { ...game(40, []), teammatesOut: [], teammatesWith: [] },
    ];
    expect(teammateAbsences(log, "PTS", [porzingis])).toEqual([
      { id: "porzingis", name: "Porzingis", games: 4, without: 20, together: 10, noun: "points", tone: "good" },
    ]);
  });

  it("has nothing to say about a double-double", () => {
    const log = [...Array.from({ length: 4 }, () => game(20, ["porzingis"])), ...Array.from({ length: 4 }, () => game(10, []))];
    expect(teammateAbsences(log, "DD", [porzingis])).toEqual([]);
  });
});
