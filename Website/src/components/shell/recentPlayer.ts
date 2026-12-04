import type { RecentPlayer } from "./recentStore";

interface InView {
  /** The slate date in view. */
  date: string;
  /** The game in view, when the page is about one game. */
  gameId?: string;
}

/**
 * The player the Players link returns to: the one last researched, when they
 * play on the night in view and, if a game is in view, in that game.
 */
export function recentPlayerFor(last: RecentPlayer | null, { date, gameId }: InView): string | undefined {
  if (!last || last.date !== date) return undefined;
  if (gameId && last.gameId !== gameId) return undefined;
  return last.id;
}
