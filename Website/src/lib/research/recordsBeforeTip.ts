import type { Game, GameTeam, TeamRecord } from "@/data/types";

/**
 * Each club's record going into each game, counted from the finals of earlier
 * nights in the list. A game on the same night does not change it, a tie counts
 * for neither side, and a scheduled or postponed game is not a loss. The games
 * keep their order.
 */
export function withRecordsBefore<T extends Game>(games: readonly T[]): T[] {
  const byDate = games.map((game, index) => ({ game, index })).sort((a, b) => a.game.date.localeCompare(b.game.date));
  const tally = new Map<string, TeamRecord>();
  const recordOf = (side: GameTeam): TeamRecord => ({ ...(tally.get(side.team.id) ?? { wins: 0, losses: 0 }) });
  const out: T[] = [...games];
  let start = 0;
  while (start < byDate.length) {
    const date = byDate[start]?.game.date;
    let end = start;
    while (end < byDate.length && byDate[end]?.game.date === date) end += 1;
    const night = byDate.slice(start, end);
    for (const { game, index } of night) {
      out[index] = { ...game, away: { ...game.away, record: recordOf(game.away) }, home: { ...game.home, record: recordOf(game.home) } };
    }
    for (const { game } of night) {
      const { status, away, home } = game;
      if (status !== "final" || typeof away.score !== "number" || typeof home.score !== "number" || away.score === home.score) continue;
      const awayWon = away.score > home.score;
      const awayRecord = recordOf(away);
      const homeRecord = recordOf(home);
      tally.set(away.team.id, awayWon ? { wins: awayRecord.wins + 1, losses: awayRecord.losses } : { wins: awayRecord.wins, losses: awayRecord.losses + 1 });
      tally.set(home.team.id, awayWon ? { wins: homeRecord.wins, losses: homeRecord.losses + 1 } : { wins: homeRecord.wins + 1, losses: homeRecord.losses });
    }
    start = end;
  }
  return out;
}
