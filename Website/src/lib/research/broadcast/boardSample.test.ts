import { describe, expect, it } from "vitest";
import { boardFigures, boardSampleFor, boardSamples, packBoardLog, sampleView, unpackBoardGame } from "./boardSample";
import type { BoardView } from "./playerBoard";

const games = (values: number[]) => values.map((pts) => ({ pts, reb: 4, ast: 3, threes: 1 }));
const view = (values: number[], line: number | null): BoardView => ({ stat: "PTS", line, overPrice: null, grade: null, defenseRank: 7, ...boardFigures(values.slice(-10), line) });

describe("board samples", () => {
  it("packs a game into one number and back", () => {
    const game = { pts: 83, reb: 25, ast: 30, threes: 14 };
    expect(unpackBoardGame(packBoardLog([game])[0]!)).toEqual(game);
    expect(unpackBoardGame(0)).toEqual({ pts: 0, reb: 0, ast: 0, threes: 0 });
  });

  it("counts the whole season and draws its newest 20 games", () => {
    const values = [...Array(20).fill(5), ...Array(20).fill(20)];
    const log = packBoardLog(games(values));
    const season = sampleView(view(values, 10.5), log, "PTS", "season");
    expect(season).toMatchObject({ hits: 20, total: 40, rate: 0.5, defenseRank: 7 });
    expect(season.bars).toHaveLength(20);
    expect(sampleView(view(values, 10.5), log, "PTS", "l15")).toMatchObject({ hits: 15, total: 15 });
    expect(sampleView(view(values, 10.5), log, "PTS", "l20").bars).toHaveLength(20);
    expect(sampleView({ ...view(values, 26.5), stat: "PRA" }, log, "PRA", "l5")).toMatchObject({ hits: 5, total: 5 });
  });

  it("leaves pushes out and never shows an empty sample as 0%", () => {
    expect(sampleView(view([10, 12], 10), packBoardLog(games([10, 12])), "PTS", "l5")).toMatchObject({ hits: 1, total: 1, rate: 1 });
    expect(sampleView(view([10], 10), packBoardLog(games([10])), "PTS", "l5")).toMatchObject({ hits: null, total: null, rate: null });
    expect(sampleView(view([], 10), [], "PTS", "season")).toMatchObject({ rate: null, bars: [] });
    expect(sampleView(view([4], null), packBoardLog(games([4])), "PTS", "l5").bars).toEqual([[1, null]]);
  });

  it("offers the last 5 and 10 from stored bars when there is no log", () => {
    expect(boardSamples([{}])).toEqual(["l5", "l10"]);
    expect(boardSamples([{ log: [] }])).toHaveLength(5);
    expect(boardSampleFor("l20", boardSamples([{}]))).toBe("l10");
    expect(boardSampleFor("nope", boardSamples([{ log: [] }]))).toBe("l10");
    const stored = view([40, 40, 40, 40, 40, 20, 10, 20, 10, 20], 15.5);
    const five = sampleView(stored, undefined, "PTS", "l5");
    expect(five).toMatchObject({ hits: 3, total: 5, rate: 0.6 });
    expect(five.bars.slice(0, 2)).toEqual([[1, 1], [0.5, 0]]);
    expect(sampleView(stored, undefined, "PTS", "season")).toBe(stored);
    expect(sampleView(view([10, 12, 12, 12, 12, 12], 10), undefined, "PTS", "l5").rate).toBeNull();
  });
});
