import { describe, expect, it } from "vitest";
import type { Grade, StatId } from "@/data/types";
import type { BroadcastPropGame, BroadcastPropPlayer } from "./broadcastProps";
import { comparedPlayer, compareParam, edgeRows, isPropCategory, matchesQueue, queueGames, sidePlayers } from "./propQueue";

function player(id: string, team: string, stat: StatId | null, grade: Grade = "B", hits: [number, number] | null = [5, 10], opponentName: string | null = null): BroadcastPropPlayer {
  return {
    id,
    name: `Player ${id}`,
    position: "G",
    headshotKey: null,
    teamAbbr: team,
    opponentAbbr: team === "NYK" ? "BOS" : "NYK",
    isHome: team === "BOS",
    prop: stat ? { stat, line: 10.5, grade, overPrice: -110, overBook: "FD", underPrice: -110, underBook: "FD" } : null,
    hits: hits ? { hits: hits[0], total: hits[1] } : null,
    log: [],
    impactNote: null,
    oppRank: null,
    zones: [],
    opponentDefRank: null,
    opponentName,
    out: false,
  };
}

const game: BroadcastPropGame = {
  id: "nyk-bos",
  label: "NYK @ BOS",
  awayAbbr: "NYK",
  homeAbbr: "BOS",
  tip: "7:30 PM",
  players: [
    player("a", "NYK", "PTS", "B", [6, 10], "Player c"),
    player("b", "NYK", "REB", "A", [3, 10]),
    player("c", "BOS", "PTS", "A-", [9, 10], "Player a"),
    player("d", "BOS", null, "B", null),
  ],
};

describe("isPropCategory", () => {
  it("accepts the stat filters and rejects anything else", () => {
    expect(isPropCategory("RA")).toBe(true);
    expect(isPropCategory("PRA")).toBe(false);
    expect(isPropCategory(null)).toBe(false);
  });
});

describe("matchesQueue and sidePlayers", () => {
  it("matches the name search and the featured stat", () => {
    expect(matchesQueue(game.players[0], " player A ", "ALL")).toBe(true);
    expect(matchesQueue(game.players[0], "", "REB")).toBe(false);
    expect(matchesQueue(game.players[3], "", "PTS")).toBe(false);
  });

  it("keeps one team's players, or both", () => {
    expect(sidePlayers(game, "home").map((entry) => entry.id)).toEqual(["c", "d"]);
    expect(sidePlayers(game, "both")).toHaveLength(4);
    expect(sidePlayers(null, "away")).toEqual([]);
  });
});

describe("queueGames", () => {
  it("sorts by grade or by hit rate and drops a game with no match", () => {
    expect(queueGames([game], "", "ALL", "grade")[0].players.map((entry) => entry.id)).toEqual(["b", "c", "a", "d"]);
    expect(queueGames([game], "", "PTS", "hitRate")[0].players.map((entry) => entry.id)).toEqual(["c", "a"]);
    expect(queueGames([game], "nobody", "ALL", "slate")).toEqual([]);
  });
});

describe("edgeRows", () => {
  it("plots only props with a record, filtered by stat and top grades", () => {
    expect(edgeRows([game], "all", "ALL", false).map((row) => row.player.id)).toEqual(["a", "b", "c"]);
    expect(edgeRows([game], "all", "ALL", true).map((row) => row.player.id)).toEqual(["b", "c"]);
    expect(edgeRows([game], "other", "ALL", false)).toEqual([]);
  });
});

describe("comparedPlayer and compareParam", () => {
  it("defaults to the named opponent, and keeps that default out of the URL", () => {
    const [a, b, c] = game.players;
    expect(comparedPlayer(null, a, [game])?.id).toBe(c.id);
    expect(comparedPlayer("b", a, [game])?.id).toBe(b.id);
    expect(comparedPlayer("none", a, [game])).toBeNull();
    expect(compareParam(c.id, a, [game])).toBeNull();
    expect(compareParam(b.id, a, [game])).toBe(b.id);
  });
});
