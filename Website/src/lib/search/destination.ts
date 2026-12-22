import type { GameStatus } from "@/data/types";
import { routes } from "@/lib/routes";

/** A game the search needs in order to open the right night. */
export interface DatedGame {
  id: string;
  date: string;
  startsAt: string;
  awayId: string;
  homeId: string;
}

/** A dated game with its saved status, so a club's next unfinished game can be found. */
export interface ClubGame extends DatedGame {
  status: GameStatus;
}

/**
 * The game to open for a club.
 * The night in view when he plays it, otherwise the next one, otherwise the last.
 */
export function gameForTeam(teamId: string, games: readonly DatedGame[], day: string): { gameId: string; date: string } | null {
  const mine = games.filter((game) => game.awayId === teamId || game.homeId === teamId);
  const byTip = (a: DatedGame, b: DatedGame) => a.startsAt.localeCompare(b.startsAt);
  const onDay = mine.filter((game) => game.date === day).sort(byTip)[0];
  const upcoming = mine.filter((game) => game.date > day).sort((a, b) => a.date.localeCompare(b.date) || byTip(a, b))[0];
  const previous = mine.filter((game) => game.date < day).sort((a, b) => b.date.localeCompare(a.date) || b.startsAt.localeCompare(a.startsAt))[0];
  const pick = onDay ?? upcoming ?? previous;
  return pick ? { gameId: pick.id, date: pick.date } : null;
}

/**
 * The club's soonest game that has not finished.
 * A live game counts. When every saved game is finished, the last one.
 */
export function upcomingGameForTeam(teamId: string, games: readonly ClubGame[]): { gameId: string; date: string } | null {
  const mine = games.filter((game) => game.awayId === teamId || game.homeId === teamId);
  const byTip = (a: ClubGame, b: ClubGame) => a.startsAt.localeCompare(b.startsAt);
  const open = mine
    .filter((game) => game.status === "scheduled" || game.status === "live")
    .sort((a, b) => a.date.localeCompare(b.date) || byTip(a, b))[0];
  const last = [...mine].sort((a, b) => b.date.localeCompare(a.date) || b.startsAt.localeCompare(a.startsAt))[0];
  const pick = open ?? last;
  return pick ? { gameId: pick.id, date: pick.date } : null;
}

/**
 * Matchup for that club's soonest unfinished game.
 * Tonight and that night's first game stay out of the URL.
 */
export function teamNextMatchupHref(league: string, teamId: string, games: readonly ClubGame[], today: string): string | null {
  const next = upcomingGameForTeam(teamId, games);
  if (!next) return null;
  const first = games.filter((game) => game.date === next.date).sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  return routes.studioMatchup(league, next.gameId === first?.id ? undefined : next.gameId, next.date === today ? undefined : next.date);
}

/**
 * Where a row goes. A player opens his chart on the game. A club opens the
 * team page, on the slate night when that night is not tonight. A club with
 * no game still opens.
 */
export function searchHref(
  league: string,
  kind: "player" | "team",
  id: string,
  target: { gameId: string; date: string } | null,
  _games: readonly DatedGame[],
  today: string,
  slate = today,
): string {
  if (kind === "team") return routes.studioTeam(league, id, slate !== today ? { date: slate } : undefined);
  const date = target && target.date !== today ? target.date : undefined;
  return routes.studioPlayers(league, id, date, target?.gameId);
}
