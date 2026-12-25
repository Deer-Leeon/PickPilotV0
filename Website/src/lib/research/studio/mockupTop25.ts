import type { Team } from "@/data/types";

export interface Top25Poll {
  publishedAt: string;
  ranks: readonly { team: string; rank: number }[];
}

export interface Top25Game {
  id: string;
  /** The game's date on the schedule, for the best win. */
  date: string;
  startsAt: string;
  opponentId: string;
  opponentAbbr: string;
  opponentName: string;
  score: number;
  opponentScore: number;
}

export interface Top25Result {
  id: string;
  opponentAbbr: string;
  opponentName: string;
  rank: number;
  score: number;
  opponentScore: number;
  won: boolean;
}

export interface Top25Record {
  wins: number;
  losses: number;
  games: Top25Result[];
}

/** The last poll published before tip. A poll at tip or later stays out. */
export function pollBeforeTip(polls: readonly Top25Poll[], startsAt: string): Top25Poll | null {
  const earlier = polls.filter((poll) => poll.publishedAt < startsAt).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return earlier[0] ?? null;
}

function rankOf(poll: Top25Poll, team: string): number | null {
  return poll.ranks.find((row) => row.team === team)?.rank ?? null;
}

/** The club's AP rank in the last poll published before tip. Null when it was unranked or no earlier poll was saved. */
export function apRankBefore(polls: readonly Top25Poll[], team: string, startsAt: string): number | null {
  const poll = pollBeforeTip(polls, startsAt);
  return poll ? rankOf(poll, team) : null;
}

/** The club's AP rank in the latest saved poll. Null when that poll left the club unranked or no poll was saved. */
export function latestApRank(polls: readonly Top25Poll[], team: string): number | null {
  const latest = [...polls].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))[0];
  return latest ? rankOf(latest, team) : null;
}

/**
 * Record against AP Top 25 opponents.
 * A game counts when the opponent was in the last poll published before tip.
 * No such games is null, not 0-0.
 */
export function top25Record(games: readonly Top25Game[], polls: readonly Top25Poll[]): Top25Record | null {
  const results: Top25Result[] = [];
  for (const game of games) {
    const poll = pollBeforeTip(polls, game.startsAt);
    if (!poll) continue;
    const rank = rankOf(poll, game.opponentId);
    if (rank === null) continue;
    results.push({
      id: game.id,
      opponentAbbr: game.opponentAbbr,
      opponentName: game.opponentName,
      rank,
      score: game.score,
      opponentScore: game.opponentScore,
      won: game.score > game.opponentScore,
    });
  }
  if (results.length === 0) return null;
  return {
    wins: results.filter((row) => row.won).length,
    losses: results.filter((row) => !row.won && row.score !== row.opponentScore).length,
    games: results.sort((a, b) => b.id.localeCompare(a.id)),
  };
}

/** Wins and losses. Null where a record has no games, never 0-0. */
export interface WinLoss {
  wins: number;
  losses: number;
}

/** The highest-ranked opponent beaten, with his rank as of that game. */
export interface Top25BestWin {
  opponentAbbr: string;
  opponentName: string;
  rank: number;
  score: number;
  opponentScore: number;
  date: string;
}

/** The four Top 25 tiles, from finals before tip. */
export interface Top25Tiles {
  top25: WinLoss | null;
  unranked: WinLoss | null;
  overall: WinLoss | null;
  bestWin: Top25BestWin | null;
}

function winLoss(games: readonly Pick<Top25Game, "score" | "opponentScore">[]): WinLoss | null {
  if (games.length === 0) return null;
  return {
    wins: games.filter((game) => game.score > game.opponentScore).length,
    losses: games.filter((game) => game.score < game.opponentScore).length,
  };
}

/**
 * Record against the Top 25, against unranked opponents, the best win and the overall record.
 * Only finals before `beforeTip` count. Each opponent's rank is the poll before that game's tip.
 * A game with no earlier poll counts in the overall record only: its opponent's rank is unknown.
 * Best win is the highest rank beaten; equal ranks go to the latest game.
 */
export function top25Tiles(games: readonly Top25Game[], polls: readonly Top25Poll[], beforeTip: string): Top25Tiles {
  const played = games.filter((game) => game.startsAt < beforeTip);
  const ranked = top25Record(played, polls);
  const unranked = played.filter((game) => {
    const poll = pollBeforeTip(polls, game.startsAt);
    return poll !== null && rankOf(poll, game.opponentId) === null;
  });
  let bestWin: Top25BestWin | null = null;
  let bestStartsAt = "";
  for (const game of played) {
    if (game.score <= game.opponentScore) continue;
    const poll = pollBeforeTip(polls, game.startsAt);
    const rank = poll ? rankOf(poll, game.opponentId) : null;
    if (rank === null) continue;
    if (bestWin && (rank > bestWin.rank || (rank === bestWin.rank && game.startsAt < bestStartsAt))) continue;
    bestWin = { opponentAbbr: game.opponentAbbr, opponentName: game.opponentName, rank, score: game.score, opponentScore: game.opponentScore, date: game.date };
    bestStartsAt = game.startsAt;
  }
  return {
    top25: ranked ? { wins: ranked.wins, losses: ranked.losses } : null,
    unranked: winLoss(unranked),
    overall: winLoss(played),
    bestWin,
  };
}

export interface MockupTop25Club {
  team: Team;
  /** AP rank before tip. Null when the club was unranked or no earlier poll was saved. */
  rank?: number | null;
  tiles: Top25Tiles;
  games: { opponentAbbr: string; opponentName: string; rank: number; score: number; opponentScore: number }[];
}

export interface MockupTop25 {
  playerId: string;
  away: MockupTop25Club | null;
  home: MockupTop25Club | null;
  side: "away" | "home" | null;
  gameDate: string | null;
}
