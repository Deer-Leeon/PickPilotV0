import type { BenchGame, ClubBenchDepth, Game } from "../../types";
import { benchDepthBySample } from "@/lib/research/benchDepth";
import { seasonOfDate } from "@/lib/season";
import { savedNba, savedNbaRevision } from "../../savedNba";
import type { SavedLineup, SavedPlayerGame } from "./realGoat";

/** Each club's played games by season, oldest first. */
export type BenchIndex = ReadonlyMap<string, ReadonlyMap<number, readonly BenchGame[]>>;

/**
 * Every club's games from the box scores, each player marked a starter when the
 * game's saved lineup flags him. A game with no saved lineup has no starters, so
 * the calculation leaves it out.
 */
export function indexBenchGames(savedLineups: readonly SavedLineup[], playerGames: readonly SavedPlayerGame[]): BenchIndex {
  const starters = new Set<string>();
  for (const lineup of savedLineups) {
    const game = `${lineup.date}|${lineup.away}|${lineup.home}`;
    for (const player of lineup.awayPlayers) if (player.starter) starters.add(`${game}|${lineup.away}|${player.playerId}`);
    for (const player of lineup.homePlayers) if (player.starter) starters.add(`${game}|${lineup.home}|${player.playerId}`);
  }
  const games = new Map<string, { team: string; season: number; game: BenchGame }>();
  for (const row of playerGames) {
    const key = `${row.date}|${row.away}|${row.home}|${row.team}`;
    let entry = games.get(key);
    if (!entry) {
      entry = { team: row.team, season: row.season, game: { date: row.date, lines: [] } };
      games.set(key, entry);
    }
    entry.game.lines.push({ min: row.min, pts: row.pts, starter: starters.has(`${key}|${row.playerId}`) });
  }
  const index = new Map<string, Map<number, BenchGame[]>>();
  for (const { team, season, game } of games.values()) {
    const seasons = index.get(team) ?? new Map<number, BenchGame[]>();
    index.set(team, seasons);
    const list = seasons.get(season) ?? [];
    seasons.set(season, list);
    list.push(game);
  }
  for (const seasons of index.values()) for (const list of seasons.values()) list.sort((a, b) => a.date.localeCompare(b.date));
  return index;
}

/** One club's bench depth before tip: its games in the game's season, dated before the game. */
export function clubBenchDepth(index: BenchIndex, abbr: string, date: string): ClubBenchDepth {
  const season = index.get(abbr)?.get(seasonOfDate(date)) ?? [];
  return benchDepthBySample(season.filter((game) => game.date < date));
}

let cached: BenchIndex | null = null;
let cachedRevision = -1;

/** Both clubs' bench depth for each game, in the same order. Built once from the saved files. */
export function loadBenchDepth(games: readonly Game[]): { away: ClubBenchDepth; home: ClubBenchDepth }[] {
  const revision = savedNbaRevision();
  if (!cached || cachedRevision !== revision) {
    const saved = savedNba();
    cached = indexBenchGames(saved.lineups, saved.logs);
    cachedRevision = revision;
  }
  const index = cached;
  return games.map((game) => ({
    away: clubBenchDepth(index, game.away.team.abbr, game.date),
    home: clubBenchDepth(index, game.home.team.abbr, game.date),
  }));
}
