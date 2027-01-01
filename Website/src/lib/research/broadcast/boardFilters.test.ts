import { describe, expect, it } from "vitest";
import { allBoardStats, boardOffer, boardRowPatch, boardSortChoices, boardStatGroups, DEFAULT_BOARD_FILTERS, gamesLabel, isDefaultBoard, nextBoardSort, onlyBoardStat, readBoardFilters, readBoardSearch, readBoardSort, statsLabel, toggleBoardGame, toggleBoardStat, writeBoardFilters, writeBoardSort, type BoardFilters, type BoardOffer } from "./boardFilters";
import { BOARD_SAMPLES } from "./boardSample";
import type { BoardView } from "./playerBoard";

const offer: BoardOffer = { games: ["bos-chi", "nop-det", "lal-den"], stats: ["PTS", "AST", "REB"], samples: BOARD_SAMPLES, graded: false };

describe("board filters", () => {
  it("reads and writes the address, leaving defaults out", () => {
    const filters: BoardFilters = { games: ["bos-chi", "nop-det"], stats: ["PTS", "AST"], sample: "l20", sort: { key: "hitRate", direction: "asc" } };
    const written = writeBoardFilters(filters);
    expect(written).toMatchObject({ games: "bos-chi,nop-det", cats: "PTS,AST", sample: "l20", sort: "hitRate-asc" });
    expect(readBoardFilters(written, offer)).toEqual(filters);
    expect(readBoardFilters({}, offer)).toEqual(DEFAULT_BOARD_FILTERS);
    expect(isDefaultBoard(DEFAULT_BOARD_FILTERS)).toBe(true);
    expect(isDefaultBoard(filters)).toBe(false);
    expect(readBoardSearch({ find: "tatum" })).toBe("tatum");
  });

  it("drops what the night cannot answer", () => {
    expect(readBoardFilters({ games: "x-y", cats: "PRA", sample: "l3", sort: "grade" }, offer)).toEqual(DEFAULT_BOARD_FILTERS);
    expect(readBoardFilters({ cats: ["AST"] }, offer).stats).toEqual(["PTS"]);
  });

  it("reads an older link only while no player is open", () => {
    expect(readBoardFilters({ game: "bos-chi", cat: "REB" }, offer)).toMatchObject({ games: ["bos-chi"], stats: ["REB"] });
    expect(readBoardFilters({ player: "a", game: "bos-chi", cat: "REB" }, offer)).toEqual(DEFAULT_BOARD_FILTERS);
  });

  it("toggles games and stats", () => {
    expect(toggleBoardGame([], "nop-det", offer.games)).toEqual(["nop-det"]);
    expect(toggleBoardGame(["nop-det"], "nop-det", offer.games)).toEqual([]);
    expect(toggleBoardGame(["bos-chi", "nop-det"], "lal-den", offer.games)).toEqual([]);
    expect(toggleBoardStat(["AST"], "PTS", offer.stats)).toEqual(["PTS", "AST"]);
    expect(toggleBoardStat(["AST"], "AST", offer.stats)).toEqual(["AST"]);
    expect(onlyBoardStat("REB")).toEqual(["REB"]);
    expect(allBoardStats(offer.stats)).toEqual(offer.stats);
    expect(boardStatGroups(offer.stats)).toEqual([{ label: "Main", stats: ["PTS", "REB", "AST"] }]);
  });

  it("labels the buttons", () => {
    expect(gamesLabel([], () => "")).toBe("All games");
    expect(gamesLabel(["a"], () => "BOS @ CHI")).toBe("BOS @ CHI");
    expect(gamesLabel(["a", "b", "c"], () => "")).toBe("3 games");
    expect(statsLabel(["PTS", "AST", "REB"])).toBe("Points +2");
  });

  it("cycles a sort and reads old ones", () => {
    const one = nextBoardSort(DEFAULT_BOARD_FILTERS.sort, "hitRate");
    const two = nextBoardSort(one, "hitRate");
    expect(writeBoardSort(one)).toBe("hitRate");
    expect(writeBoardSort(two)).toBe("hitRate-asc");
    expect(nextBoardSort(two, "hitRate")).toEqual(DEFAULT_BOARD_FILTERS.sort);
    expect(writeBoardSort(null)).toBe("slate");
    expect(readBoardSort("slate")).toBeNull();
    expect(readBoardSort("grade")).toEqual({ key: "grade", direction: "desc" });
    expect(readBoardSort("line-up")).toEqual(DEFAULT_BOARD_FILTERS.sort);
    expect(boardSortChoices(false).some((choice) => choice.value === "grade")).toBe(false);
    for (const choice of boardSortChoices(true)) expect(readBoardSort(choice.value)).toEqual(choice.sort);
  });

  it("opens a row on its stat and sample and keeps the filters", () => {
    const filters = { ...DEFAULT_BOARD_FILTERS, games: ["bos-chi"], sample: "l15" as const };
    expect(boardRowPatch(filters, "AST", "l15", "PTS")).toMatchObject({ games: "bos-chi", game: null, sample: "l15", cat: "AST", stat: "AST", window: null, filters: "n:15" });
    expect(boardRowPatch(filters, "PTS", "season", "PTS")).toMatchObject({ stat: null, window: "season", filters: null });
  });

  it("offers what the rows carry", () => {
    const view: BoardView = { stat: "PTS", line: 1, overPrice: null, grade: "A", hits: null, total: null, rate: null, bars: [], defenseRank: null };
    expect(boardOffer([{ gameId: "a-b", byStat: { REB: view, AST: view } }])).toEqual({ games: ["a-b"], stats: ["REB", "AST"], samples: ["l5", "l10"], graded: true });
  });
});
