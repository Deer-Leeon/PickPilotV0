import { describe, expect, it } from "vitest";
import { getGameMatchup, getSlate, getSlateDates } from "@/data/repository";
import type { PlayerProp, StatId } from "@/data/types";
import { broadcastMarket, broadcastOpener, broadcastPropBoard, courtZones, featuredStat, resolveBroadcastPlayer } from "./broadcastProps";
import { defaultBroadcastPlayer } from "./propLog";

const four = [
  { zone: "atb3", share: 40, oppRank: 4 },
  { zone: "rc3", share: 11, oppRank: 25 },
  { zone: "paint", share: 10, oppRank: 15 },
  { zone: "lc3", share: 9, oppRank: 21 },
];

describe("courtZones", () => {
  it("keeps a stored mid-range share and its own rank", () => {
    const zones = courtZones([...four, { zone: "mid", share: 14, oppRank: 8 }], 3);
    expect(zones.find((zone) => zone.zone === "mid")).toEqual({ zone: "mid", share: 14, oppRank: 8 });
  });

  it("derives a missing mid-range share from the other four and uses the defense rank", () => {
    expect(courtZones(four, 3).find((zone) => zone.zone === "mid")).toEqual({ zone: "mid", share: 30, oppRank: 3 });
    expect(courtZones(four.map((zone) => ({ ...zone, share: 25 })), 3).find((zone) => zone.zone === "mid")).toBeUndefined();
  });
});

describe("broadcastOpener", () => {
  it("opens on the same player as the board the page builds, on every date", async () => {
    for (const { date } of await getSlateDates("nba")) {
      const games = await getSlate("nba", date);
      const matchups = await Promise.all(games.map((game) => getGameMatchup("nba", game.id)));
      const players = broadcastPropBoard(games, matchups, new Map()).flatMap((game) => game.players);
      expect(broadcastOpener(matchups)).toBe(defaultBroadcastPlayer(players.map((player) => ({ id: player.id, grade: player.prop?.grade ?? null }))));
    }
  });

  it("has nobody to open on without rotations", () => {
    expect(broadcastOpener([null])).toBeNull();
  });
});

describe("resolveBroadcastPlayer", () => {
  it("opens on the named player, else the named game's opener, else the night's", async () => {
    const [{ date }] = await getSlateDates("nba");
    const games = await getSlate("nba", date);
    const matchups = await Promise.all(games.map((game) => getGameMatchup("nba", game.id)));
    const board = broadcastPropBoard(games, matchups, new Map());
    const night = broadcastOpener(matchups);
    expect(resolveBroadcastPlayer({}, games, matchups)).toMatchObject({ fallback: night, playerId: night });

    const last = board.at(-1)!;
    const gameOpener = broadcastOpener([matchups[games.findIndex((game) => game.id === last.id)]!]);
    expect(resolveBroadcastPlayer({ game: last.id }, games, matchups).playerId).toBe(gameOpener);

    const named = last.players.at(-1)!;
    expect(resolveBroadcastPlayer({ player: named.id, game: board[0]!.id }, games, matchups).playerId).toBe(named.id);
    expect(resolveBroadcastPlayer({ player: "nobody" }, games, matchups).playerId).toBe(night);
  });

  it("pairs the player with his opponent, the compare named in the URL, or no one", async () => {
    const [{ date }] = await getSlateDates("nba");
    const games = await getSlate("nba", date);
    const matchups = await Promise.all(games.map((game) => getGameMatchup("nba", game.id)));
    const board = broadcastPropBoard(games, matchups, new Map());
    const starter = board.flatMap((game) => game.players).find((player) => player.opponentName)!;
    const opponent = board.flatMap((game) => game.players).find((player) => player.name === starter.opponentName && player.id !== starter.id)!;
    expect(resolveBroadcastPlayer({ player: starter.id }, games, matchups).partnerId).toBe(opponent.id);
    expect(resolveBroadcastPlayer({ player: starter.id, compare: "none" }, games, matchups).partnerId).toBeNull();
    const other = board.flatMap((game) => game.players).find((player) => player.id !== starter.id && player.id !== opponent.id)!;
    expect(resolveBroadcastPlayer({ player: starter.id, compare: other.id }, games, matchups).partnerId).toBe(other.id);
  });
});

describe("broadcastMarket", () => {
  const prop = (stat: StatId) => ({ stat }) as PlayerProp;
  const ordered = [prop("PTS"), prop("REB"), prop("AST")];

  it("charts the asked market, else the featured prop, else the best", () => {
    expect(broadcastMarket(ordered, "REB", "AST")?.stat).toBe("AST");
    expect(broadcastMarket(ordered, "REB", null)?.stat).toBe("REB");
    expect(broadcastMarket(ordered, "REB", "3PM")?.stat).toBe("REB");
    expect(broadcastMarket(ordered, "DD", null)?.stat).toBe("PTS");
    expect(broadcastMarket(ordered, null, null)?.stat).toBe("PTS");
    expect(broadcastMarket([], "PTS", "PTS")).toBeNull();
  });
});

describe("featuredStat", () => {
  it("reads the player's featured prop from the rotations, and null for someone not in them", async () => {
    const [{ date }] = await getSlateDates("nba");
    const games = await getSlate("nba", date);
    const matchups = await Promise.all(games.map((game) => getGameMatchup("nba", game.id)));
    for (const player of broadcastPropBoard(games, matchups, new Map()).flatMap((game) => game.players)) {
      expect(featuredStat(matchups, player.id)).toBe(player.prop?.stat ?? null);
    }
    expect(featuredStat(matchups, "nobody")).toBeNull();
  });
});
