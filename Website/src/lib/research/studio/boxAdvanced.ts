import type { LiveBoxRow } from "./mockupLive";

/**
 * Field goals with each three counted as one and a half.
 * Null when he has taken no shot, or a shooting figure is missing.
 */
export function effectiveFgPct(row: Pick<LiveBoxRow, "fgm" | "fg3m" | "fga">): number | null {
  if (row.fgm === null || row.fg3m === null || row.fga === null || row.fga === 0) return null;
  return (row.fgm + 0.5 * row.fg3m) / row.fga;
}

/**
 * Points against the shots and free throws it took to score them.
 * Null when he has neither a field goal nor a free throw, or a figure is missing.
 */
export function trueShootingPct(row: Pick<LiveBoxRow, "pts" | "fga" | "fta">): number | null {
  if (row.pts === null || row.fga === null || row.fta === null) return null;
  const attempts = row.fga + 0.44 * row.fta;
  if (attempts === 0) return null;
  return row.pts / (2 * attempts);
}
