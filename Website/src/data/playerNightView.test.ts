import { describe, expect, it } from "vitest";
import { broadcastPropBoard } from "@/lib/research/broadcast/broadcastProps";
import { playerNightView } from "@/lib/research/broadcast/playerNightView";
import { comparedPlayer } from "@/lib/research/broadcast/propQueue";
import { DEFAULT_SEASON } from "@/lib/season";
import { loadRealMatchups, loadRealResearch, savedPlayerNightDates } from "./fixtures/nba/realResearchLoad";
import { loadRealGames } from "./fixtures/nba/realSchedule";
import { ensureSavedNba } from "./savedNba";
import { sharePlayerNight } from "./shareSeasonCards";
import type { Game, GameMatchup, PlayerResearch } from "./types";

async function loadNight(date: string): Promise<{ games: Game[]; matchups: GameMatchup[]; research: PlayerResearch[] }> {
  await ensureSavedNba();
  const games = loadRealGames(DEFAULT_SEASON).filter((game) => game.date === date);
  const matchups = loadRealMatchups(games);
  const researchById = new Map<string, PlayerResearch>();
  for (let index = 0; index < games.length; index++) {
    const matchup = matchups[index];
    const game = games[index];
    if (!matchup || !game) continue;
    for (const roster of [matchup.rosters.away, matchup.rosters.home]) {
      for (const entry of [...roster.starters, ...roster.bench]) {
        const detail = loadRealResearch(game, entry.player.id);
        if (detail) researchById.set(entry.player.id, detail);
      }
    }
  }
  return { games, matchups, research: [...researchById.values()] };
}

function rosterIds(matchups: readonly GameMatchup[]): string[] {
  return matchups.flatMap((matchup) =>
    [...matchup.rosters.away.starters, ...matchup.rosters.away.bench, ...matchup.rosters.home.starters, ...matchup.rosters.home.bench].map(
      (entry) => entry.player.id,
    ),
  );
}

async function nightWithPlayers(): Promise<{
  date: string;
  named: string;
  other: string;
  partner: string | null;
  missing: string | null;
  night: Awaited<ReturnType<typeof loadNight>>;
}> {
  await ensureSavedNba();
  const dates = [...savedPlayerNightDates()].sort();
  for (const date of dates) {
    const night = await loadNight(date);
    const ids = night.research.map((item) => item.player.id);
    if (ids.length < 3) continue;
    const board = broadcastPropBoard(night.games, night.matchups, new Map(night.research.map((item) => [item.player.id, item])));
    const named = ids[0]!;
    const selected = board.flatMap((game) => game.players).find((player) => player.id === named) ?? null;
    const partner = comparedPlayer(selected, board)?.id ?? null;
    const other = ids.find((id) => id !== named && id !== partner);
    if (!other) continue;
    const missing = rosterIds(night.matchups).find((id) => !ids.includes(id)) ?? null;
    return { date, named, other, partner, missing, night };
  }
  throw new Error("No saved Players night has three research bundles.");
}

describe("slim player night", () => {
  it("keeps the named player's research, drops the rest, and still covers the board", async () => {
    const { named, other, partner, missing, night } = await nightWithPlayers();
    const slim = playerNightView(night.games, night.matchups, night.research, named);
    const kept = slim.research.map((item) => item.player.id);

    expect(kept).toContain(named);
    expect(kept).not.toContain(other);
    expect(kept.every((id) => id === named || id === partner)).toBe(true);
    expect(slim.rows.map((row) => row.id).sort()).toEqual([...new Set(rosterIds(night.matchups))].sort());
    expect(slim.rows.length).toBeGreaterThan(slim.research.length);

    if (missing) {
      const row = slim.rows.find((item) => item.id === missing);
      expect(row).toBeDefined();
      expect(row).toMatchObject({ hits: null, total: null, rate: null });
      expect(kept).not.toContain(missing);
    }
  });

  it("sends no research when the address names no player", async () => {
    const { night } = await nightWithPlayers();
    const slim = playerNightView(night.games, night.matchups, night.research, null);
    expect(slim.research).toEqual([]);
    expect(slim.rows.length).toBeGreaterThan(0);
  });

  it("still shares games and rosters on a slim night", async () => {
    const { named, night } = await nightWithPlayers();
    const slim = sharePlayerNight(playerNightView(night.games, night.matchups, night.research, named));
    expect(slim.research[0]?.game).toBe(slim.games.find((game) => game.id === slim.research[0]?.game.id));
    expect(slim.research[0]?.rosters).toBe(slim.matchups.find((matchup) => matchup.rosters.gameId === slim.research[0]?.game.id)?.rosters);
  });
});
