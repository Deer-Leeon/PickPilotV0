import { beforeEach, describe, expect, it } from "vitest";
import type { Game, NightMatchup } from "@/data/types";
import type { PlayerFile, PlayerNightBoard } from "@/lib/research/broadcast/playerFile";
import { IDLE_CONCURRENCY, pauseIdlePrefetch, playersNightFromHref, queueIdlePlayers, resetPrefetch, resumeIdlePrefetch, warmPlayer } from "./prefetchNights";
import { clearVisitedNights, noteNightVersions, peekVisitedNight, rememberVisitedNight } from "./visitedNights";

const DATE = "2026-12-20";
const board: PlayerNightBoard = {
  games: [{ id: "uta-phi" } as Game],
  matchups: [{ rosters: { gameId: "uta-phi" } } as NightMatchup],
  rows: [],
};
const file = (id: string) => ({ player: { id }, gameId: "uta-phi" }) as PlayerFile;
const target = (playerId: string, date = DATE) => ({ league: "nba", date, today: "2026-12-25", playerId });
const hold = () => rememberVisitedNight({ ...board, rows: [], date: DATE, version: "v1", today: "2026-12-25", research: {} });
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("prefetchNights", () => {
  beforeEach(() => {
    clearVisitedNights();
    noteNightVersions({ [DATE]: "v1" });
    resetPrefetch();
  });

  it("loads the night and the player together, once", async () => {
    const asked: string[] = [];
    resetPrefetch({
      board: async () => (asked.push("board"), board),
      player: async (_league, _date, _version, id) => (asked.push(id), [file(id)]),
    });
    await Promise.all([warmPlayer(target("bailey")), warmPlayer(target("bailey"))]);
    expect(asked).toEqual(["board", "bailey"]);
    expect(peekVisitedNight(DATE)?.research.bailey?.game.id).toBe("uta-phi");
    await warmPlayer(target("bailey"));
    expect(asked).toHaveLength(2);
  });

  it("asks only for the player when the night is held", async () => {
    hold();
    let boards = 0;
    resetPrefetch({ board: async () => ((boards += 1), board), player: async (_l, _d, _v, id) => [file(id)] });
    await warmPlayer(target("bailey"));
    expect(boards).toBe(0);
    expect(peekVisitedNight(DATE)?.research.bailey).toBeDefined();
  });

  it("asks for nothing on a date with no night", async () => {
    resetPrefetch({ board: () => Promise.reject(new Error("asked")), player: () => Promise.reject(new Error("asked")) });
    await warmPlayer(target("bailey", "2026-12-24"));
  });

  it("keeps idle work to a few at a time and lets a hover past it", async () => {
    hold();
    const started: string[] = [];
    const open: (() => void)[] = [];
    resetPrefetch({
      player: (_l, _d, _v, id) => {
        started.push(id);
        return new Promise((resolve) => open.push(() => resolve([file(id)])));
      },
    });
    queueIdlePlayers(["a", "b", "c"].map((id) => target(id)));
    expect(started).toHaveLength(IDLE_CONCURRENCY);
    void warmPlayer(target("bailey"));
    expect(started).toEqual(["a", "b", "bailey"]);
    open[0]?.();
    await settle();
    expect(started).toEqual(["a", "b", "bailey", "c"]);
  });

  it("holds idle work while a night is opening, and never loads a whole night for it", async () => {
    const started: string[] = [];
    resetPrefetch({ board: async () => (started.push("board"), board), player: async (_l, _d, _v, id) => (started.push(id), [file(id)]) });
    queueIdlePlayers([target("a")]);
    expect(started).toEqual([]);
    hold();
    pauseIdlePrefetch();
    queueIdlePlayers([target("a")]);
    expect(started).toEqual([]);
    resumeIdlePrefetch();
    await settle();
    expect(started).toEqual(["a"]);
  });

  it("reads the Players night a search href would open", () => {
    expect(playersNightFromHref("/nba/studio/players?player=bailey&date=2026-12-20", "2026-12-25")).toEqual({ playerId: "bailey", date: "2026-12-20" });
    expect(playersNightFromHref("/nba/studio/players?player=bailey", "2026-12-25")).toEqual({ playerId: "bailey", date: "2026-12-25" });
    expect(playersNightFromHref("/nba/studio/team/lal", "2026-12-25")).toBeNull();
  });
});
