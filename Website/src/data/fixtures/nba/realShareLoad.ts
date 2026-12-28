import type { ClubShare, Game } from "../../types";
import { clubShareBySample, EMPTY_CLUB_SHARE, type ClubShareGame } from "@/lib/research/studio/clubShare";
import { DEFAULT_SEASON, PRIOR_SEASON, seasonOfDate } from "@/lib/season";
import { savedNba, savedNbaRevision } from "../../savedNba";
import { played, type SavedPlayerGame } from "./realGoat";
import { loadGoatIndex } from "./realMatchupLoad";

/** Each club's played games by season, oldest first. */
export type ShareIndex = ReadonlyMap<string, ReadonlyMap<number, readonly ClubShareGame[]>>;

/**
 * Every club's games from the box scores. A game counts when at least one
 * player logged minutes. Tonight's lineup is not read.
 */
export function indexShareGames(playerGames: readonly SavedPlayerGame[], slugs: ReadonlyMap<number, string>): ShareIndex {
  const games = new Map<string, { team: string; season: number; game: ClubShareGame }>();
  for (const row of playerGames) {
    if (row.team !== row.away && row.team !== row.home) continue;
    if (!played(row.min)) continue;
    const key = `${row.date}|${row.away}|${row.home}|${row.team}`;
    let entry = games.get(key);
    if (!entry) {
      entry = {
        team: row.team,
        season: row.season,
        game: {
          date: row.date,
          season: row.season,
          opponentAbbr: row.team === row.away ? row.home : row.away,
          players: [],
        },
      };
      games.set(key, entry);
    }
    entry.game.players.push({
      id: slugs.get(row.playerId) ?? `player-${row.playerId}`,
      name: row.name,
      pts: row.pts,
      reb: row.reb,
      ast: row.ast,
      fg3m: row.fg3m ?? null,
    });
  }
  const index = new Map<string, Map<number, ClubShareGame[]>>();
  for (const { team, season, game } of games.values()) {
    const seasons = index.get(team) ?? new Map<number, ClubShareGame[]>();
    index.set(team, seasons);
    const list = seasons.get(season) ?? [];
    seasons.set(season, list);
    list.push(game);
  }
  for (const seasons of index.values()) for (const list of seasons.values()) list.sort((a, b) => a.date.localeCompare(b.date));
  return index;
}

/** One club's Scoring share before tip: its boxes dated before the game. */
export function clubShare(index: ShareIndex, abbr: string, date: string, opponentAbbr: string): ClubShare {
  const season = seasonOfDate(date);
  const current = (index.get(abbr)?.get(season) ?? []).filter((game) => game.date < date);
  const prior = season === DEFAULT_SEASON ? (index.get(abbr)?.get(PRIOR_SEASON) ?? []).filter((game) => game.date < date) : [];
  if (current.length === 0 && prior.length === 0) return EMPTY_CLUB_SHARE;
  return clubShareBySample(current, prior, opponentAbbr);
}

let cached: ShareIndex | null = null;
let cachedRevision = -1;

/** Both clubs' Scoring share for each game, in the same order. Built once from the saved files. */
export function loadClubShare(games: readonly Game[]): { away: ClubShare; home: ClubShare }[] {
  const revision = savedNbaRevision();
  if (!cached || cachedRevision !== revision) {
    const saved = savedNba();
    cached = indexShareGames(saved.logs, loadGoatIndex().slugs);
    cachedRevision = revision;
  }
  const index = cached;
  return games.map((game) => ({
    away: clubShare(index, game.away.team.abbr, game.date, game.home.team.abbr),
    home: clubShare(index, game.home.team.abbr, game.date, game.away.team.abbr),
  }));
}
