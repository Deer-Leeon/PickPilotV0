import type { TeammateWithout } from "@/data/types";
import { formatAverage, lastName } from "@/lib/format";

/** Each side of the split needs this many games before the line is shown. */
export const MIN_WITHOUT_GAMES = 3;

/** A teammate's games this season, only the ones he played. */
export interface TeammateGames {
  id: string;
  name: string;
  games: readonly { date: string; pts: number }[];
}

/**
 * The club's leading scorer, by points per game this season, among the teammates
 * with three games on each side: the team's games the injured player played, and
 * the ones he did not. A game he is missing from the box score counts as missed.
 * A tie goes to name order. Null when no teammate qualifies.
 */
export function teammateWithout({
  teamDates,
  hisPlayedDates,
  teammates,
  since = null,
}: {
  /** The dates of the club's finals this season. */
  teamDates: readonly string[];
  /** The dates of those finals in which he logged minutes. */
  hisPlayedDates: readonly string[];
  teammates: readonly TeammateGames[];
  /** His last game for another club this season. The club's games up to it were not games he missed. */
  since?: string | null;
}): TeammateWithout | null {
  const team = new Set(since === null ? teamDates : teamDates.filter((date) => date > since));
  const played = new Set(hisPlayedDates);
  let best: { split: TeammateWithout; season: number } | null = null;
  for (const teammate of teammates) {
    const together: number[] = [];
    const without: number[] = [];
    for (const game of teammate.games) {
      if (!team.has(game.date)) continue;
      (played.has(game.date) ? together : without).push(game.pts);
    }
    if (together.length < MIN_WITHOUT_GAMES || without.length < MIN_WITHOUT_GAMES) continue;
    const season = mean([...together, ...without]);
    const split: TeammateWithout = {
      playerId: teammate.id,
      playerName: teammate.name,
      together: mean(together),
      togetherGames: together.length,
      without: mean(without),
      withoutGames: without.length,
    };
    if (!best || season > best.season || (season === best.season && teammate.name.localeCompare(best.split.playerName) < 0)) {
      best = { split, season };
    }
  }
  return best?.split ?? null;
}

/** "Herro 22.1 to 21.5 points, 6 games without": with him, then without him. */
export function formatWithout(split: TeammateWithout): string {
  const games = split.withoutGames === 1 ? "1 game" : `${split.withoutGames} games`;
  return `${lastName(split.playerName)} ${formatAverage(split.together)} to ${formatAverage(split.without)} points, ${games} without`;
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
