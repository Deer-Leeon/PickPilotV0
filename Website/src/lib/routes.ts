import type { StatId } from "@/data/types";

/**
 * Every in-app URL is built here, so a route can be renamed in one place.
 */

export const DEFAULT_LEAGUE = "nba";

export const GAME_SECTIONS = ["matchup", "players", "lines", "injuries"] as const;
export type GameSection = (typeof GAME_SECTIONS)[number];

export const GAME_SECTION_LABELS: Record<GameSection, string> = {
  matchup: "Matchup",
  players: "Players",
  lines: "Game lines",
  injuries: "Injuries",
};

export const routes = {
  games: (league: string, date?: string) => (date ? `/${league}/games?date=${date}` : `/${league}/games`),
  broadcast: (league: string, gameId?: string) =>
    gameId ? `/${league}/broadcast?game=${gameId}` : `/${league}/broadcast`,
  broadcastMatchup: (league: string, gameId?: string) =>
    gameId ? `/${league}/broadcast/matchup?game=${gameId}` : `/${league}/broadcast/matchup`,
  broadcastPlayers: (league: string) => `/${league}/broadcast/players`,
  broadcastLeaders: (league: string) => `/${league}/broadcast/leaders`,
  studioGames: (league: string, date?: string) => (date ? `/${league}/studio?date=${date}` : `/${league}/studio`),
  studioMatchup: (league: string, gameId?: string, date?: string) => {
    const params = new URLSearchParams();
    if (gameId) params.set("game", gameId);
    if (date) params.set("date", date);
    const query = params.toString();
    return query ? `/${league}/studio/matchup?${query}` : `/${league}/studio/matchup`;
  },
  studioPlayers: (league: string, playerId?: string, date?: string, gameId?: string) => {
    const params = new URLSearchParams();
    if (playerId) params.set("player", playerId);
    if (gameId) params.set("game", gameId);
    if (date) params.set("date", date);
    const query = params.toString();
    return query ? `/${league}/studio/players?${query}` : `/${league}/studio/players`;
  },
  studioProps: (league: string, date?: string) => (date ? `/${league}/studio/props?date=${date}` : `/${league}/studio/props`),
  studioLeaders: (league: string, date?: string) =>
    date ? `/${league}/studio/leaders?date=${date}` : `/${league}/studio/leaders`,
  game: (league: string, gameId: string, section: GameSection = "matchup") => `/${league}/games/${gameId}/${section}`,
  players: (league: string) => `/${league}/players`,
  player: (league: string, playerId: string, options?: { stat?: StatId }) =>
    options?.stat
      ? `/${league}/players/${playerId}?stat=${encodeURIComponent(options.stat)}`
      : `/${league}/players/${playerId}`,
  leaders: (league: string) => `/${league}/leaders`,
};
