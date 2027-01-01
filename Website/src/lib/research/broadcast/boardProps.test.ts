import { describe, expect, it } from "vitest";
import type { Grade } from "@/data/types";
import { studioLinks } from "@/lib/routes";
import { injuryMark } from "../injuryMark";
import { playerBoardStandOuts } from "../standOuts/playerBoard";
import { DEFAULT_BOARD_FILTERS } from "./boardFilters";
import { batchThrough, boardCount, boardList, boardPerformers, boardProps, isHotProp, playerProps } from "./boardProps";
import { boardFigures, packBoardLog } from "./boardSample";
import type { BoardRow, BoardStat, BoardView } from "./playerBoard";

function row(id: string, gameId: string, pts: number[], lines: Partial<Record<BoardStat, number>>, extra: { rank?: number; grade?: Grade } = {}): BoardRow {
  const log = pts.map((value) => ({ pts: value, reb: 5, ast: 5, threes: 0 }));
  const view = (stat: BoardStat, values: number[]): BoardView => ({ stat, line: lines[stat] ?? null, overPrice: null, grade: extra.grade ?? null, defenseRank: extra.rank ?? null, ...boardFigures(values.slice(-10), lines[stat] ?? null) });
  const byStat = { PTS: view("PTS", pts), AST: view("AST", pts.map(() => 5)) };
  return { ...byStat.PTS, id, name: id, position: "G", headshotKey: null, teamAbbr: "BOS", matchup: "", gameId, byStat, log: packBoardLog(log) };
}

const hot = Array(20).fill(20);
const cold = [...Array(10).fill(20), ...Array(10).fill(5)];
const rows = [row("c", "a-b", cold, { PTS: 10.5, AST: 4.5 }, { rank: 20, grade: "C" }), row("a", "a-b", hot, { PTS: 15.5 }, { rank: 5, grade: "A" }), row("b", "c-d", hot, { PTS: 12.5 }), row("d", "c-d", hot, {})];
const ids = (list: readonly BoardRow[]) => list.map((entry) => entry.id);

describe("board props", () => {
  it("lists one row per posted prop and folds players without one", () => {
    const list = boardProps(rows, { ...DEFAULT_BOARD_FILTERS, stats: ["PTS", "AST"] });
    expect(list.shown.map((entry) => entry.key)).toEqual(["a:PTS", "b:PTS", "c:PTS", "c:AST"]);
    expect(ids(list.folded)).toEqual(["d"]);
    expect(boardCount(list)).toBe("4 props");
  });

  it("filters games and lists everyone unfolded when nobody has a line", () => {
    expect(ids(boardProps(rows, { ...DEFAULT_BOARD_FILTERS, games: ["c-d"] }).shown)).toEqual(["b"]);
    const none = boardProps(rows, { ...DEFAULT_BOARD_FILTERS, games: ["c-d"], stats: ["AST"] });
    expect(ids(none.shown)).toEqual(["b", "d"]);
    expect(none.folded).toEqual([]);
    expect(boardCount(none)).toBe("2 players");
    expect(boardCount(boardList([], null))).toBe("0 props");
  });

  it("sorts both ways with missing values last", () => {
    const sorted = (key: "player" | "line" | "hitRate" | "def" | "grade", direction: "asc" | "desc") => ids(boardProps(rows, { ...DEFAULT_BOARD_FILTERS, sort: { key, direction } }).shown);
    expect(sorted("player", "asc")).toEqual(["a", "b", "c"]);
    expect(sorted("line", "desc")).toEqual(["a", "b", "c"]);
    expect(sorted("hitRate", "asc")[0]).toBe("c");
    expect(sorted("def", "desc")).toEqual(["c", "a", "b"]);
    expect(sorted("def", "asc")).toEqual(["a", "c", "b"]);
    expect(sorted("grade", "desc")).toEqual(["a", "c", "b"]);
    expect(sorted("grade", "asc")).toEqual(["c", "a", "b"]);
  });

  it("sorts inside a search rank", () => {
    const found = [...playerProps(rows[0]!, ["PTS"], "l10", 2), ...playerProps(rows[1]!, ["PTS"], "l10", 1)];
    expect(ids(boardList(found, { key: "player", direction: "asc" }).shown)).toEqual(["c", "a"]);
  });

  it("follows the sample and keeps each performer once", () => {
    expect(boardProps(rows, { ...DEFAULT_BOARD_FILTERS, sample: "l20" }).shown.find((row) => row.id === "c")!.rate).toBe(0.5);
    expect(ids(boardPerformers(rows, { stats: ["PTS", "AST"], sample: "l5" }))).toEqual(["a", "b", "c"]);
    expect(isHotProp(rows[3]!)).toBe(false);
    expect(batchThrough(0)).toBe(60);
    expect(batchThrough(60)).toBe(120);
  });
});

describe("players who are out on the board", () => {
  const out = (minutes: number, injury = "Ankle") => injuryMark({ status: "OUT", injury, minutes }, { date: "2026-12-30", status: "scheduled" })!;
  const bare = [
    { ...row("g", "a-b", hot, {}), injury: out(20, "G League - Two-Way (2026-12-30, NOP@DET).") },
    { ...row("x", "a-b", hot, {}), injury: out(10) },
    { ...row("y", "a-b", hot, {}), injury: out(30) },
    row("z", "a-b", hot, {}),
  ];

  it("come last among players without a line, and a sort works inside each tier", () => {
    expect(ids(boardProps(bare, DEFAULT_BOARD_FILTERS).shown)).toEqual(["z", "y", "x", "g"]);
    expect(ids(boardProps([rows[0]!, ...bare], DEFAULT_BOARD_FILTERS).folded)).toEqual(["z", "y", "x", "g"]);
    expect(ids(boardProps(bare, { ...DEFAULT_BOARD_FILTERS, sort: { key: "player", direction: "asc" } }).shown)).toEqual(["z", "x", "y", "g"]);
    const found = bare.flatMap((entry) => playerProps(entry, ["PTS"], "l10"));
    expect(ids(boardList(found, null, { searched: true }).shown)).toEqual(["g", "x", "y", "z"]);
  });

  it("keep a posted line in place but are never recommended", () => {
    const hurt = { ...rows[1]!, injury: out(30) };
    const links = studioLinks("nba");
    expect(ids(boardProps([hurt, rows[2]!], DEFAULT_BOARD_FILTERS).shown)).toEqual(["a", "b"]);
    expect(ids(boardPerformers([hurt, rows[2]!], DEFAULT_BOARD_FILTERS))).toEqual(["b"]);
    expect(isHotProp(rows[1]!)).toBe(true);
    expect(isHotProp(hurt)).toBe(false);
    expect(playerBoardStandOuts([rows[1]!], links).length).toBeGreaterThan(0);
    expect(playerBoardStandOuts([hurt], links)).toEqual([]);
  });
});
