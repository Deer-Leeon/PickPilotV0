import type { MockupLastFiveClub, MockupLastFiveGame } from "./mockupLastFive";
import type { MockupRestClub, RestDay } from "./teamRest";

/** One of the eight calendar days before the matchup. Newest first. */
export interface OddsLastEightDay {
  date: string;
  /** The finished game that day. Null on a day off, or when the score was not saved. */
  game: MockupLastFiveGame | null;
}

/**
 * Join the rest window to finished-game details.
 * A game older than the window stays out. A day off has no game.
 */
export function oddsLastEightDays(window: readonly RestDay[], games: readonly MockupLastFiveGame[]): OddsLastEightDay[] {
  const byDate = new Map<string, MockupLastFiveGame>();
  for (const game of games) {
    if (!byDate.has(game.date)) byDate.set(game.date, game);
  }
  return [...window].reverse().map((day) => ({
    date: day.date,
    game: day.played ? (byDate.get(day.date) ?? null) : null,
  }));
}

/** Both clubs' last eight days, ready for the wide Odds card. */
export function oddsLastEightDaysMatchup(
  rest: { away: MockupRestClub; home: MockupRestClub },
  games: { away: MockupLastFiveClub; home: MockupLastFiveClub },
): { away: OddsLastEightDay[]; home: OddsLastEightDay[] } {
  return {
    away: oddsLastEightDays(rest.away.window, games.away.games),
    home: oddsLastEightDays(rest.home.window, games.home.games),
  };
}
