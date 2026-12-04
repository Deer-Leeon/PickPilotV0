import { beforeAll, describe, expect, it } from "vitest";
import { getSlate, getSlateDates } from "@/data/repository";
import type { Game, SlateDate } from "@/data/types";
import { defaultSlateDate } from "@/lib/slateDate";
import { activeBroadcastNav, broadcastNavItems, broadcastPlace } from "./broadcastNavItems";

let dates: SlateDate[];
let games: Game[];

beforeAll(async () => {
  dates = await getSlateDates("nba");
  games = (await Promise.all(dates.map(({ date }) => getSlate("nba", date)))).flat();
});

describe("broadcast navigation", () => {
  it("keeps Games lit on a game's matchup", () => {
    expect(activeBroadcastNav("/nba/broadcast")).toBe("games");
    expect(activeBroadcastNav("/nba/broadcast/matchup")).toBe("games");
    expect(activeBroadcastNav("/nba/broadcast/players")).toBe("players");
    expect(activeBroadcastNav("/nba/broadcast/leaders")).toBe("leaders");
  });

  it("opens tonight's pages with no context, and Leaders comes last as the secondary item", () => {
    expect(broadcastNavItems("nba").map((item) => [item.label, item.href, item.secondary])).toEqual([
      ["Games", "/nba/broadcast", false],
      ["Players", "/nba/broadcast/players", false],
      ["Leaders", "/nba/broadcast/leaders", true],
    ]);
  });

  it("carries the date on every link, the game on Games, and the player or else the game on Players", () => {
    const [gamesLink, players, leaders] = broadcastNavItems("nba", { date: "2026-11-14", gameId: "nyk-bos", playerId: "jalen-brunson" });
    expect(gamesLink!.href).toBe("/nba/broadcast?game=nyk-bos&date=2026-11-14");
    expect(players!.href).toBe("/nba/broadcast/players?player=jalen-brunson&date=2026-11-14");
    expect(leaders!.href).toBe("/nba/broadcast/leaders?date=2026-11-14");
    expect(broadcastNavItems("nba", { gameId: "nyk-bos" })[1]!.href).toBe("/nba/broadcast/players?game=nyk-bos");
  });
});

describe("broadcastPlace", () => {
  it("takes a matchup's date from its game", () => {
    const tomorrow: SlateDate = { date: "2099-01-02", isToday: false, gameCount: 1 };
    const game: Game = { ...games[0]!, id: "tomorrow-game", date: tomorrow.date };
    const place = broadcastPlace("/nba/broadcast/matchup", { date: null, game: game.id }, [...dates, tomorrow], [...games, game]);
    expect(place).toMatchObject({ date: tomorrow.date, gameId: game.id });
  });

  it("opens tonight's first game on a matchup with no game", () => {
    const today = defaultSlateDate(dates);
    const first = games.find((game) => game.date === today);
    expect(broadcastPlace("/nba/broadcast/matchup", { date: null, game: null }, dates, games)).toEqual({ date: today, today, gameId: first?.id });
  });

  it("reads the date and game elsewhere, dropping ones that are not on the slate", () => {
    const today = defaultSlateDate(dates);
    expect(broadcastPlace("/nba/broadcast/leaders", { date: "1999-01-01", game: "nobody" }, dates, games)).toEqual({ date: today, today, gameId: undefined });
    const game = games.find((entry) => entry.date === today)!;
    expect(broadcastPlace("/nba/broadcast", { date: null, game: game.id }, dates, games).gameId).toBe(game.id);
  });
});
