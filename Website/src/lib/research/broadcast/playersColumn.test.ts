import { describe, expect, it } from "vitest";
import type { Game, GameStatus } from "@/data/types";
import { SAMPLE_GAME, SAMPLE_MATCHUP } from "@/lib/research/knownGame";
import { broadcastPropBoard, type BroadcastPropGame } from "./broadcastProps";
import type { BoardView } from "./playerBoard";
import { columnGames, columnPatch, columnStat, columnState, columnStats, columnView, followPatch, listedGames, narrowPatch, otherNightPatch, playerGameId, revealTop, statPatch, togglePatch } from "./playersColumn";

const [first] = broadcastPropBoard([SAMPLE_GAME], [SAMPLE_MATCHUP], new Map()) as [BroadcastPropGame];
const second: BroadcastPropGame = { ...first, id: "lal-den", players: [{ ...first.players[0]!, id: "other" }] };
const empty: BroadcastPropGame = { ...first, id: "mia-chi", players: [] };
const board = [first, second, empty];
const someone = first.players[0]!.id;

function game(id: string, status: GameStatus = "scheduled", score: number | null = null, startsAt = SAMPLE_GAME.startsAt): Game {
  return { ...SAMPLE_GAME, id, status, startsAt, away: { ...SAMPLE_GAME.away, score }, home: { ...SAMPLE_GAME.home, score: score === null ? null : score - 2 } };
}

describe("columnGames", () => {
  it("lists every game earliest first, including those with no players", () => {
    const games = [game("nyk-bos"), game("mia-chi", "scheduled", null, "2026-11-13T23:00:00.000Z"), game("sas-okc")];
    const tiles = columnGames(SAMPLE_GAME.date, games, board);
    expect(tiles.map((tile) => [tile.game.id, tile.hasPlayers])).toEqual([["mia-chi", false], ["nyk-bos", true], ["sas-okc", false]]);
    expect(tiles[0]!.name).toMatch(/no players yet$/);
    expect(tiles[1]!.name).toMatch(/^Players in /);
  });

  it("puts the weekday over the tip, and the status over the score", () => {
    const tile = (entry: Game) => {
      const { top, bottom } = columnGames(SAMPLE_GAME.date, [entry], board)[0]!;
      return [top, bottom];
    };
    expect(tile(game("nyk-bos"))).toEqual(["Fri", "7:30 PM"]);
    expect(tile(game("nyk-bos", "live", 50))).toEqual(["Live", "50–48"]);
    expect(tile(game("nyk-bos", "final", 101))).toEqual(["Final", "101–99"]);
    expect(tile(game("nyk-bos", "final"))).toEqual(["Final", null]);
    expect(tile(game("nyk-bos", "postponed"))).toEqual(["Postponed", null]);
  });

  it("puts the same on one line for the open game", () => {
    const header = (entry: Game) => columnGames(SAMPLE_GAME.date, [entry], board)[0]!.header;
    expect(header(game("nyk-bos"))).toBe("Fri 7:30 PM");
    expect(header(game("nyk-bos", "live", 50))).toBe("50–48");
    expect(header(game("nyk-bos", "live"))).toBe("");
    expect(header(game("nyk-bos", "final", 101))).toBe("Final 101–99");
    expect(header(game("nyk-bos", "final"))).toBe("Final");
    expect(columnGames(SAMPLE_GAME.date, [game("nyk-bos")], board)[0]!.joiner).toBe("@");
  });
});

describe("columnView", () => {
  it("shows the list on the board unless a game is named", () => {
    expect(columnView({}, board)).toBeNull();
    expect(columnView({ game: "lal-den" }, board)).toBe("lal-den");
  });

  it("shows the open player's game unless another or the list is named", () => {
    expect(columnView({ player: someone }, board)).toBe("nyk-bos");
    expect(columnView({ player: someone, game: "lal-den" }, board)).toBe("lal-den");
    expect(columnView({ player: someone, game: "all" }, board)).toBeNull();
  });

  it("falls back when the named game is unknown or empty", () => {
    expect(columnView({ game: "nope" }, board)).toBeNull();
    expect(columnView({ game: "mia-chi" }, board)).toBeNull();
    expect(columnView({ player: someone, game: "nope" }, board)).toBe("nyk-bos");
    expect(columnView({ player: "nobody" }, board)).toBeNull();
  });
});

describe("columnPatch", () => {
  it("leaves defaults out and reads back as the same view", () => {
    expect(columnPatch(null, null)).toEqual({ game: null });
    expect(columnPatch("lal-den", null)).toEqual({ game: "lal-den" });
    expect(columnPatch("nyk-bos", "nyk-bos")).toEqual({ game: null });
    expect(columnPatch(null, "nyk-bos")).toEqual({ game: "all" });
    for (const player of [null, someone]) {
      for (const next of [null, "nyk-bos", "lal-den"]) {
        expect(columnView({ player, ...columnPatch(next, playerGameId(board, player)) }, board)).toBe(next);
      }
    }
  });
});

describe("expanding and narrowing", () => {
  const closed = { gameId: null, only: false };
  const open = { gameId: "lal-den", only: false };

  it("toggles one game at a time", () => {
    expect(togglePatch("lal-den", closed, null)).toEqual({ game: "lal-den", only: null });
    expect(togglePatch("nyk-bos", open, null)).toEqual({ game: "nyk-bos", only: null });
    expect(togglePatch("lal-den", open, null)).toEqual({ game: null, only: null });
    expect(togglePatch("nyk-bos", { gameId: "nyk-bos", only: false }, "nyk-bos")).toEqual({ game: "all", only: null });
  });

  it("narrows to one game and brings the rest back around it", () => {
    const narrowed = columnState(narrowPatch("lal-den", closed, null), board);
    expect(narrowed).toEqual({ gameId: "lal-den", only: true });
    const tiles = columnGames(SAMPLE_GAME.date, [game("nyk-bos"), game("lal-den")], board);
    expect(listedGames(tiles, narrowed).map((tile) => tile.game.id)).toEqual(["lal-den"]);
    expect(listedGames(tiles, open)).toHaveLength(2);
    expect(columnState(narrowPatch(null, narrowed, null), board)).toEqual(open);
    expect(columnState({ only: "1" }, board)).toEqual(closed);
  });

  it("keeps the narrowing only for a player in that game", () => {
    const narrowed = { gameId: "nyk-bos", only: true };
    expect(columnState({ player: someone, ...followPatch("nyk-bos", narrowed) }, board)).toEqual(narrowed);
    expect(followPatch("lal-den", narrowed)).toEqual({ game: null, only: null });
  });
});

describe("the column's stat", () => {
  const view = {} as BoardView;
  const all = columnStats([{ byStat: { PRA: view, PTS: view, REB: view, PR: view } }]);

  it("offers only the stats the rows carry, in menu order", () => {
    expect(all).toEqual(["PTS", "REB", "PR", "PRA"]);
    expect(columnStats([])).toEqual(["PTS"]);
  });

  it("defaults to points and follows the chart beside an open player", () => {
    expect(columnStat({}, all, false)).toBe("PTS");
    expect(columnStat({ cat: "ALL" }, all, false)).toBe("PTS");
    expect(columnStat({ cat: "REB", stat: "PRA" }, all, false)).toBe("REB");
    expect(columnStat({ cats: "REB" }, all, false)).toBe("REB");
    expect(columnStat({ cats: "PTS,REB" }, all, false)).toBe("PTS");
    expect(columnStat({ cat: "PR", cats: "REB" }, all, false)).toBe("PR");
    expect(columnStat({ cat: "REB", stat: "PRA" }, all, true)).toBe("PRA");
    expect(columnStat({ cat: "REB", stat: "DD" }, all, true)).toBe("REB");
  });

  it("starts where the chart does when the address names no stat", () => {
    expect(columnStat({}, all, true, "REB")).toBe("REB");
    expect(columnStat({ stat: "PTS" }, all, true, "REB")).toBe("PTS");
    expect(columnStat({ cat: "PR" }, all, true, "REB")).toBe("PR");
    expect(columnStat({}, all, true, "DD")).toBe("PTS");
    expect(columnStat({}, all, false, "REB")).toBe("PTS");
  });

  it("writes both and leaves defaults out", () => {
    expect(statPatch("REB", all)).toEqual({ cat: "REB" });
    expect(statPatch("PTS", all, "PTS")).toEqual({ cat: null, stat: null, line: null });
    expect(statPatch("PTS", all, "REB")).toEqual({ cat: null, stat: "PTS", line: null });
    expect(statPatch("REB", all, "REB")).toEqual({ cat: "REB", stat: null, line: null });
    expect(statPatch("DD", all, "PTS")).toEqual({ stat: "DD", line: null });
    for (const stat of all) {
      for (const chart of [null, "PTS", "REB"] as const) expect(columnStat(statPatch(stat, all, chart), all, true, chart)).toBe(stat);
    }
  });
});

describe("otherNightPatch", () => {
  it("opens a game or a player on that night and clears the search", () => {
    const target = { date: "2026-12-10", gameId: "lal-den", playerId: null };
    expect(otherNightPatch(target, "2026-12-09", "PTS", ["PTS", "REB"])).toEqual({ date: "2026-12-10", player: null, game: "lal-den", only: null, q: null, stat: null, line: null, cat: null });
    expect(otherNightPatch({ ...target, playerId: "a" }, "2026-12-10", "REB", ["PTS", "REB"], "lakers")).toMatchObject({ q: "lakers" });
    expect(otherNightPatch({ ...target, playerId: "a" }, "2026-12-10", "REB", ["PTS", "REB"])).toMatchObject({ date: null, player: "a", game: null, cat: "REB", stat: "REB" });
  });
});

describe("revealTop", () => {
  const base = { scroll: 100, height: 600, tile: 80 };

  it("leaves a visible game or row alone", () => {
    expect(revealTop({ ...base, game: 150, row: null })).toBeNull();
    expect(revealTop({ ...base, game: 0, row: { top: 300, bottom: 350 } })).toBeNull();
  });

  it("brings a game near the bottom to the top", () => {
    expect(revealTop({ ...base, game: 600, row: null })).toBe(600);
    expect(revealTop({ ...base, game: 900, row: { top: 1000, bottom: 1050 } })).toBe(900);
  });

  it("scrolls further for a row deep in the game", () => {
    const top = revealTop({ ...base, game: 0, row: { top: 1200, bottom: 1250 } })!;
    expect(top).toBeGreaterThan(650);
    expect(top).toBeLessThanOrEqual(1120);
  });
});
