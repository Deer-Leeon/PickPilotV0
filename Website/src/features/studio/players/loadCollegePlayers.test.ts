import { describe, expect, it } from "vitest";
import { getCbbClubBoxes, getRealGames, getSearchIndex } from "@/data/repository";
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
});
