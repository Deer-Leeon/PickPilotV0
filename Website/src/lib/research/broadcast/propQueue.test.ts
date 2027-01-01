import { describe, expect, it } from "vitest";
import type { Grade, StatId } from "@/data/types";
import { injuryMark } from "../injuryMark";
import { gameOpener, pickBroadcastPlayer, type BroadcastPropGame, type BroadcastPropPlayer } from "./broadcastProps";
import { comparedPlayer } from "./propQueue";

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
  };
}

const game: BroadcastPropGame = {
  id: "nyk-bos",
  label: "NYK @ BOS",
  awayAbbr: "NYK",
  homeAbbr: "BOS",
  tip: "7:30 PM",
  lineup: "confirmed",
  players: [
    player("a", "NYK", "PTS", "B", [6, 10], "Player c"),
    player("b", "NYK", "REB", "A", [3, 10]),
    player("c", "BOS", "PTS", "A-", [9, 10], "Player a"),
    player("d", "BOS", null, "B", null),
  ],
};

describe("comparedPlayer", () => {
  it("is the player lined up across from him, and no one when the lineup names none", () => {
    const [a, , c] = game.players;
    expect(comparedPlayer(a, [game])?.id).toBe(c.id);
    expect(comparedPlayer(game.players[1], [game])).toBeNull();
    expect(comparedPlayer(null, [game])).toBeNull();
  });
});

describe("gameOpener", () => {
  const injury = injuryMark({ status: "OUT", injury: "Ankle" }, { date: "2026-12-30", status: "scheduled" })!;

  it("passes over players ruled out, unless everyone is", () => {
    const hurt = { ...game, players: game.players.map((entry) => (entry.id === "b" ? { ...entry, injury } : entry)) };
    expect(gameOpener(game)).toBe("b");
    expect(gameOpener(hurt)).toBe("c");
    expect(pickBroadcastPlayer([hurt], {}).fallback).toBe("c");
    expect(pickBroadcastPlayer([hurt], { player: "b" }).playerId).toBe("b");
    expect(gameOpener({ ...game, players: game.players.map((entry) => ({ ...entry, injury })) })).toBe("b");
  });
});
