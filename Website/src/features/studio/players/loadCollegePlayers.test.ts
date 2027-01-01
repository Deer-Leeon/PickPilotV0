import { describe, expect, it } from "vitest";
import { getCbbClubBoxes, getCbbNightProps, getRealGames, getSearchIndex } from "@/data/repository";
import { collegePlayerResearch } from "@/lib/research/studio/collegePlayerResearch";
import {
  collegeFindPlayer,
  collegeGameRoster,
  collegePlayerLog,
} from "@/lib/research/studio/collegePlayers";

describe("college Players seed", () => {
  it("opens Jeremy Fears Jr. and his log from the saved boxes", async () => {
    const [games, search, away, home] = await Promise.all([
      getRealGames("cbb"),
      getSearchIndex("cbb"),
      getCbbClubBoxes("cbb-2514"),
      getCbbClubBoxes("cbb-127"),
    ]);
    const game = games.find((entry) => entry.id === "cbb-2514-cbb-127" && entry.date === "2026-11-02");
    expect(game).toBeDefined();
    expect(search.players.some((player) => player.id === "cbb-4711255" && player.name === "Jeremy Fears Jr." && player.headshotKey === null)).toBe(true);
    const roster = collegeGameRoster(game!, away?.logs ?? null, home?.logs ?? null);
    expect(roster.home.some((player) => player.id === "cbb-4711255")).toBe(true);
    const found = collegeFindPlayer("cbb-4711255", game!, away?.logs ?? null, home?.logs ?? null);
    expect(found?.player.name).toBe("Jeremy Fears Jr.");
    expect(found?.player.headshotKey).toBeNull();
    const log = collegePlayerLog("cbb-4711255", game!.home.team, home?.logs ?? null, games);
    expect(log.length).toBeGreaterThanOrEqual(5);
    expect(log.every((row) => row.min !== null && row.min > 0)).toBe(true);
    expect(log.some((row) => row.date === "2026-11-02" && row.pts === 13)).toBe(true);
  });

  it("keeps a night with no props on the step 8 log", async () => {
    expect(await getCbbNightProps("cbb", "2026-11-02")).toEqual([]);
  });

  it("builds chart research when Jeremy Fears Jr. has a seed line", async () => {
    const [games, away, home, props] = await Promise.all([
      getRealGames("cbb"),
      getCbbClubBoxes("cbb-2473"),
      getCbbClubBoxes("cbb-127"),
      getCbbNightProps("cbb", "2026-12-22"),
    ]);
    const game = games.find((entry) => entry.id === "cbb-2473-cbb-127" && entry.date === "2026-12-22");
    expect(game).toBeDefined();
    const roster = collegeGameRoster(game!, away?.logs ?? null, home?.logs ?? null);
    const found = collegeFindPlayer("cbb-4711255", game!, away?.logs ?? null, home?.logs ?? null);
    const log = collegePlayerLog("cbb-4711255", game!.home.team, home?.logs ?? null, games);
    const research = collegePlayerResearch({
      player: found!.player,
      team: game!.home.team,
      opponent: game!.away.team,
      game: game!,
      log,
      props,
      roster,
    });
    expect(research?.props.some((prop) => prop.stat === "PTS" && prop.line === 16.5 && prop.grade === null)).toBe(true);
    expect(research?.priorLog).toEqual([]);
    expect(research?.olderLog).toEqual([]);
    expect(research?.gameLog.length).toBeGreaterThanOrEqual(8);
    expect(research?.player.headshotKey).toBeNull();
  });
});
