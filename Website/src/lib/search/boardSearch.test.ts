import { describe, expect, it } from "vitest";
import { boardOffer, DEFAULT_BOARD_FILTERS, type BoardFilters } from "@/lib/research/broadcast/boardFilters";
import { packBoardLog } from "@/lib/research/broadcast/boardSample";
import { boardExamples, boardGamePatch, searchBoard } from "./boardSearch";
import { context, DATE, index, rows, teams, tiles } from "./knownSlate";
import { buildSlateIndex } from "./slateIndex";

const offer = boardOffer(rows);
const search = (query: string, more: Partial<BoardFilters> = {}) => searchBoard(index, query, context, { ...DEFAULT_BOARD_FILTERS, ...more }, offer);
const names = (query: string, more?: Partial<BoardFilters>) => search(query, more).list.shown.map((row) => row.name);

describe("searchBoard", () => {
  it("shows every prop of a named player, whatever games are ticked", () => {
    const found = search("tatum", { games: ["den-lal"] });
    expect(found.list.shown.map((row) => row.on)).toEqual(["PRA", "PTS", "REB", "AST", "3PM"]);
    expect(found.mixed).toBe(true);
    expect(found.spans.get("jayson-tatum")).toEqual([[7, 12]]);
  });

  it("keeps the ticked stats for a team or a group, and offers the game", () => {
    const found = search("celtics", { stats: ["AST"] });
    expect(found.list.shown.map((row) => row.name)).toEqual(["Jayson Tatum", "Jaylen Brown", "Derrick White"]);
    expect(found.list.shown.every((row) => row.on === "AST")).toBe(true);
    expect(found.list.folded.map((row) => row.name)).toEqual(["Neemias Queta Jr."]);
    expect(found.mixed).toBe(false);
    expect(found.strip.map((hit) => hit.title)).toEqual(["Celtics @ Bulls"]);
    expect(names("centers")).toEqual(["Nikola Vucevic", "Nikola Jokic"]);
    expect(names("live")).toHaveLength(5);
    expect(search("live").strip).toEqual([]);
  });

  it("lists both clubs of a matchup", () => {
    expect(names("celtics vs bulls")).toHaveLength(5);
    expect(names("bos chi")).toHaveLength(5);
  });

  it("lets a typed stat and sample override the menus", () => {
    const found = search("tatum assists l5");
    expect(found).toMatchObject({ stats: ["AST"], sample: "l5", mixed: false });
    expect(found.list.shown[0]).toMatchObject({ on: "AST", total: 5 });
    expect(found.chips.map((chip) => chip.label)).toEqual(["Assists", "Last 5"]);
    expect(search("tatum season").sample).toBe("l10");
  });

  it("sorts inside a rank and puts the best rates first for hot", () => {
    expect(names("celtics", { sort: { key: "player", direction: "asc" } })[0]).toBe("Derrick White");
    expect(names("hot threes").slice(0, 3)).toEqual(["Derrick White", "Jayson Tatum", "Nikola Jokic"]);
    expect(search("hot").list.folded).toEqual([]);
  });

  it("keeps a named player without lines in view", () => {
    expect(names("james")).toEqual(["Bronny James"]);
    expect(names("queta")).toEqual(["Neemias Queta Jr."]);
  });

  it("offers other nights in the strip", () => {
    expect(search("wembanyama")).toMatchObject({ list: { shown: [] }, strip: [{ title: "Victor Wembanyama", date: "2026-12-10" }] });
    expect(search("james").strip.map((hit) => hit.title)).toEqual(["LeBron James"]);
    expect(search("tomorrow").strip.map((hit) => hit.title)).toEqual(["Lakers @ Celtics", "Spurs @ Thunder"]);
    expect(search("tadom").suggestions).toContain("Jayson Tatum");
    expect(search("tatum xqzv").dropped).toEqual(["xqzv"]);
  });

  it("has no cap on matches", () => {
    expect(names("l5")).toHaveLength(8);
  });

  it("moves a picked game and the typed choices into the filters", () => {
    expect(boardGamePatch(DEFAULT_BOARD_FILTERS, "bos-chi", search("celtics assists l5"), offer)).toMatchObject({ games: "bos-chi", cats: "AST", sample: "l5", find: null });
    expect(boardGamePatch(DEFAULT_BOARD_FILTERS, "bos-chi", null, offer)).toMatchObject({ games: "bos-chi", cats: null });
  });

  it("builds examples from the night", () => {
    expect(boardExamples(index, offer)).toEqual(["hot threes l5", "celtics guards", "jayson tatum assists"]);
    const logged = rows.map((row) => ({ ...row, log: packBoardLog(Array(30).fill({ pts: 30, reb: 10, ast: 10, threes: 4 })) }));
    const full = buildSlateIndex({ date: DATE, games: tiles, rows: logged, teams, index: null });
    expect(boardExamples(full, boardOffer(logged))[0]).toBe("hot threes season");
    expect(searchBoard(full, "hot threes season", context, DEFAULT_BOARD_FILTERS, boardOffer(logged)).list.shown[0]).toMatchObject({ on: "3PM", total: 30 });
  });
});
