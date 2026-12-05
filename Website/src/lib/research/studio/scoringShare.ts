export interface SharePlayer {
  id: string;
  name: string;
  points: number;
}

export interface ShareRow {
  /** Null for the players folded into one bar. */
  id: string | null;
  name: string;
  /** Whole percent of the team's listed points. The rows sum to 100. */
  share: number;
}

/** How many players keep their own bar. Everyone else is one bar. */
export const NAMED_SHARES = 5;

/**
 * Each player's share of his team's points. The biggest shares are named.
 * The players after them are one row. No points means nothing to share.
 */
export function scoringShare(players: readonly SharePlayer[], named = NAMED_SHARES): ShareRow[] {
  const scored = players.filter((player) => player.points > 0);
  const total = scored.reduce((sum, player) => sum + player.points, 0);
  if (total <= 0) return [];
  const ranked = [...scored].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
  const head = ranked.slice(0, named);
  const tail = ranked.slice(named);
  const groups = [
    ...head.map((player) => ({ id: player.id, name: player.name, points: player.points })),
    ...(tail.length > 0
      ? [{ id: null, name: "The rest", points: tail.reduce((sum, player) => sum + player.points, 0) }]
      : []),
  ];
  const exact = groups.map((group) => (group.points / total) * 100);
  const shares = wholePercents(exact);
  return groups.map((group, index) => ({ id: group.id, name: group.name, share: shares[index] }));
}

/** Largest remainders, so the whole percents still add up to 100. */
function wholePercents(exact: readonly number[]): number[] {
  const floors = exact.map((value) => Math.floor(value));
  let left = 100 - floors.reduce((sum, value) => sum + value, 0);
  const order = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  const shares = [...floors];
  for (const item of order) {
    if (left <= 0) break;
    shares[item.index] += 1;
    left -= 1;
  }
  return shares;
}
