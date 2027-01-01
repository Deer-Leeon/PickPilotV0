import { describe, expect, it } from "vitest";
import type { OppRanks } from "@/data/types";
import { DEFENSE_STATS, packDefense } from "../statDefense";
import { STAT_IDS } from "../stats";
import { packBoardRows, unpackBoardRows } from "./boardRowPack";
import { boardValues, hasExtraStats, packBoardLog, packExtraLog, sampleView, unpackExtraGame } from "./boardSample";
import type { BroadcastPropGame, BroadcastPropPlayer } from "./broadcastProps";
import { boardRows, rowForStat, type BoardPosting } from "./playerBoard";
import { columnStats } from "./playersColumn";
import { opponentPropRank } from "./propLog";
import { unlinedForm } from "./unlinedForm";

const core = { pts: 20, reb: 10, ast: 2, threes: 1 };
const log = Array.from({ length: 12 }, (_, index) => ({ id: `g${index}`, date: `2026-12-${10 + index}`, ...core, reb: index % 2 ? 10 : 4, stl: index % 3, blk: 0, tov: 2, ...(index > 5 ? { q1p: 6 } : {}) }));
const player = (games: BroadcastPropPlayer["log"]): BroadcastPropPlayer => ({
  id: "a", name: "A", position: "G", headshotKey: null, teamAbbr: "NYK", opponentAbbr: "BOS", isHome: false,
  prop: null, hits: null, log: games, impactNote: null, oppRank: null, zones: [], opponentDefRank: null, opponentName: null,
});
const slate = (games: BroadcastPropPlayer["log"]): BroadcastPropGame[] => [{ id: "nyk-bos", label: "", awayAbbr: "NYK", homeAbbr: "BOS", tip: "", lineup: "confirmed", players: [player(games)] }];
const ranks = { dvp: 5, defRtg: 8 } as OppRanks;
const def = packDefense(DEFENSE_STATS.map((stat) => (stat === "STL" ? 21 : null)));
const posting = new Map<string, BoardPosting>([["a", { ranks, def, props: [{ stat: "STL", line: 1.5, overPrice: 130, underPrice: 0, book: "DK", grade: null, milestone: true }] }]]);

describe("extra board stats", () => {
  it("packs counts and keeps missing ones missing", () => {
    const games = [{ ...core, stl: 3, q1p: 0 }, core];
    const more = packExtraLog(games);
    expect(unpackExtraGame({ ...core }, more, 0)).toEqual(games[0]);
    expect(unpackExtraGame({ ...core }, more, 1)).toEqual(core);
    expect(boardValues(packBoardLog(games), more, "STL", 10)).toEqual([3]);
    expect(hasExtraStats([core])).toBe(false);
  });

  it("stores only posted lines and rebuilds the same views", () => {
    const built = boardRows(slate(log), posting);
    const packed = packBoardRows(built);
    expect(packed[0]!.lines).toEqual([["STL", 1.5, 130, null, "DK", 1]]);
    expect(unpackBoardRows(JSON.parse(JSON.stringify(packed)))).toEqual(built);
    const row = rowForStat(built[0]!, "STL");
    expect(row).toMatchObject({ line: 1.5, milestone: true, defenseRank: 21, total: 10 });
    expect(sampleView(row, row.log, "STL", "season", row.more).total).toBe(12);
    expect(columnStats(built)).toEqual(STAT_IDS);
    expect(opponentPropRank("PTS", ranks, def)).toEqual({ rank: 5, label: "DEF" });
  });

  it("opens older rows with only the stats they carry", () => {
    const [row] = unpackBoardRows(packBoardRows(boardRows(slate(log.map(({ id, date }) => ({ id, date, ...core }))))));
    expect(columnStats([row!])).toHaveLength(8);
  });

  it("describes a row without a line", () => {
    const [row] = boardRows(slate(log), posting);
    expect(unlinedForm(rowForStat(row!, "STL"))).toBeNull();
    expect(unlinedForm(rowForStat(row!, "TOV"))?.text).toBe("2.0 TOV avg");
    expect(unlinedForm(rowForStat(row!, "DD"))?.text).toBe("DD in 5 of 10");
    expect(unlinedForm(rowForStat(row!, "FTA"))).toBeNull();
    expect(unlinedForm({ stat: "PTS", line: null })).toBeNull();
  });
});
