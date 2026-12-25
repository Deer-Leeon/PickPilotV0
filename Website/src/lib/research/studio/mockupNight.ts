import type { Game, GameStatus, Team } from "@/data/types";
import { gamesOnNight } from "@/lib/slateTeams";

/** One club in a pair. The score is null until the game is live or final, never 0. */
export interface MockupNightSide {
  team: Team;
  score: number | null;
  /** AP rank before tip. Absent when the club is unranked. */
  rank?: number;
}

/** One game on the night, away then home. */
export interface MockupNightGame {
  id: string;
  date: string;
  startsAt: string;
  status: GameStatus;
  away: MockupNightSide;
  home: MockupNightSide;
  /** True when the saved college flag says the game is at a neutral site. */
  neutral?: true;
}

/** Every game on the night of his club's game, earliest tip first. */
export interface MockupNight {
  playerId: string;
  team: Team;
  /** His club's game. Null when the club has no saved game. */
  gameId: string | null;
  gameDate: string | null;
  games: readonly MockupNightGame[];
}

function side(entry: Game["away"], status: GameStatus): MockupNightSide {
  return {
    team: entry.team,
    score: (status === "final" || status === "live") && typeof entry.score === "number" ? entry.score : null,
    ...(entry.rank != null ? { rank: entry.rank } : {}),
  };
}

/** Every game on `date`, as Team selector draws it: each a pair, earliest tip first, then by id. A score appears on a live game or a final. */
export function nightGames(date: string, games: readonly Game[]): MockupNightGame[] {
  return gamesOnNight(games, date).map((entry) => ({
    id: entry.id,
    date: entry.date,
    startsAt: entry.startsAt,
    status: entry.status,
    away: side(entry.away, entry.status),
    home: side(entry.home, entry.status),
    ...(entry.neutral === true ? { neutral: true as const } : {}),
  }));
}

/** The night of `game`, as Team selector draws it: each game a pair, earliest tip first, then by id. */
export function mockupNight(playerId: string, team: Team, game: Game | null, games: readonly Game[]): MockupNight {
  if (!game) return { playerId, team, gameId: null, gameDate: null, games: [] };
  return {
    playerId,
    team,
    gameId: game.id,
    gameDate: game.date,
    games: nightGames(game.date, games),
  };
}
