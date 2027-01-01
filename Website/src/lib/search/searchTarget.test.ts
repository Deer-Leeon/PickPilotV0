import { describe, expect, it } from "vitest";
import { gamesOfClub, packAppearances, searchTarget, unpackAppearances, type RosteredGame } from "./searchTarget";

const game = (date: string, awayId: string, homeId: string, players: string[] = ["a"]): RosteredGame => ({
  id: `${awayId}-${homeId}`,
  date,
  startsAt: `${date}T23:00:00Z`,
  awayId,
  homeId,
  players,
});

const games = [game("2026-12-12", "bos", "chi"), game("2026-12-08", "bos", "atl", ["a", "b"]), game("2026-12-09", "lal", "mia", [])];

describe("appearances", () => {
  it("packs each player's games in order and leaves empty games out", () => {
    const packed = packAppearances(games, new Map([["a", 31.26]]));
    expect(packed.games.map(([date]) => date)).toEqual(["2026-12-08", "2026-12-12"]);
    expect(packed.players).toEqual({ a: [31.3, [0, 1]], b: [null, [0]] });
    const open = unpackAppearances(packed);
    expect(open.players.get("a")?.games.map((entry) => entry.id)).toEqual(["bos-atl", "bos-chi"]);
  });

  it("reads a file without appearances as empty", () => {
    expect(unpackAppearances(undefined).players.size).toBe(0);
  });
});

describe("searchTarget", () => {
  it("opens the same night, else the next, else the latest", () => {
    expect(searchTarget(games, "2026-12-09")?.id).toBe("lal-mia");
    expect(searchTarget(games, "2026-12-10")?.id).toBe("bos-chi");
    expect(searchTarget(games, "2026-12-20")?.id).toBe("bos-chi");
    expect(searchTarget([], "2026-12-20")).toBeNull();
  });

  it("holds to one night when asked", () => {
    expect(searchTarget(games, "2026-12-10", true)).toBeNull();
    expect(searchTarget(games, "2026-12-08", true)?.id).toBe("bos-atl");
  });

  it("lists a club's games earliest first", () => {
    expect(gamesOfClub(games, "bos").map((entry) => entry.date)).toEqual(["2026-12-08", "2026-12-12"]);
  });
});
