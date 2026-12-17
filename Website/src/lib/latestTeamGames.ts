import type { GameStatus } from "@/data/types";

/** The fields that decide which game is a team's latest final. */
export interface TeamGame {
  id: string;
  date: string;
  startsAt: string;
  status: GameStatus;
  away: { team: { id: string } };
  home: { team: { id: string } };
}

/**
 * Each club's newest final, once. A later game that has not finished does not
 * count, and a postponed game does not take the place of the final before it.
 */
export function latestTeamGames<T extends TeamGame>(games: readonly T[]): T[] {
  const latest = new Map<string, T>();
  const finals = games
    .filter((game) => game.status === "final")
    .sort((a, b) => a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id));
  for (const game of finals) {
    latest.set(game.away.team.id, game);
    latest.set(game.home.team.id, game);
  }
  const unique = new Map<string, T>();
  for (const game of latest.values()) unique.set(game.id, game);
  return [...unique.values()].sort((a, b) => a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id));
}
