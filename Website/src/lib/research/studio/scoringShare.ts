import type { ClubSharePlayer, SampleLine } from "@/data/types";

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

/** The counting stats Matchup's share can split. */
export const SHARE_STATS = ["pts", "reb", "ast", "fg3"] as const;
export type ShareStat = (typeof SHARE_STATS)[number];

/** The switch's word, the table's column head, and the noun in a sentence. */
export const SHARE_STAT_LABELS: Record<ShareStat, { option: string; head: string; noun: string }> = {
  pts: { option: "Points", head: "PTS", noun: "points" },
  reb: { option: "Rebounds", head: "REB", noun: "rebounds" },
  ast: { option: "Assists", head: "AST", noun: "assists" },
  fg3: { option: "3PM", head: "3PM", noun: "threes" },
};

/** Lineup samples still store no threes, so `sampleTotals` stays on these three. */
export type SampleShareStat = Exclude<ShareStat, "fg3">;

/** How many players keep their own bar. Everyone else is one bar. */
export const NAMED_SHARES = 5;

/**
 * Each player's share of his team's points. The biggest shares are named.
 * `keepId` stays named even when he ranks below them, and his points leave
 * the rest. The players after the named rows are one row. No points means
 * nothing to share.
 */
export function scoringShare(players: readonly SharePlayer[], named = NAMED_SHARES, keepId?: string): ShareRow[] {
  const scored = players.filter((player) => player.points > 0);
  const total = scored.reduce((sum, player) => sum + player.points, 0);
  if (total <= 0) return [];
  const ranked = [...scored].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
  const head = ranked.slice(0, named);
  const kept = keepId ? ranked.find((player) => player.id === keepId) : undefined;
  if (kept && !head.some((player) => player.id === kept.id)) head.push(kept);
  const namedIds = new Set(head.map((player) => player.id));
  const tail = ranked.filter((player) => !namedIds.has(player.id));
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

/**
 * Each player's total of one stat in a sample: his average times the games he
 * played, so a player who appeared twice weighs less than a regular. A player
 * with no average or no games in the sample is left out.
 */
export function sampleTotals(players: readonly { id: string; name: string; line: SampleLine }[], stat: SampleShareStat): SharePlayer[] {
  return players.flatMap((player) => {
    const average = player.line.averages?.[stat];
    if (average === undefined || player.line.games <= 0) return [];
    return [{ id: player.id, name: player.name, points: Math.round(average * player.line.games) }];
  });
}

/**
 * Packed club totals for one stat. A missing three stays out of the split,
 * never drawn as 0. Points, rebounds and assists are always recorded.
 */
export function clubShareSplit(players: readonly ClubSharePlayer[], stat: ShareStat): SharePlayer[] {
  return players.flatMap((player) => {
    const points = stat === "fg3" ? player.fg3m : player[stat];
    if (points === null) return [];
    return [{ id: player.id, name: player.name, points }];
  });
}

/** True when the club played, but no box in the sample recorded a three. */
export function threesUnrecorded(players: readonly ClubSharePlayer[]): boolean {
  return players.length > 0 && players.every((player) => player.fg3m === null);
}

/** A share row with the total behind it. "The rest" carries the sum of everyone folded into it. */
export interface ShareBreakdownRow extends ShareRow {
  total: number;
}

/** `scoringShare` with each row's total, so the table beside the donut draws finished numbers. */
export function shareBreakdown(players: readonly SharePlayer[], named = NAMED_SHARES, keepId?: string): ShareBreakdownRow[] {
  const rows = scoringShare(players, named, keepId);
  const byId = new Map(players.map((player) => [player.id, player.points]));
  const namedIds = new Set(rows.flatMap((row) => (row.id ? [row.id] : [])));
  const rest = players.reduce((sum, player) => (namedIds.has(player.id) || player.points <= 0 ? sum : sum + player.points), 0);
  return rows.map((row) => ({ ...row, total: row.id === null ? rest : (byId.get(row.id) ?? 0) }));
}
