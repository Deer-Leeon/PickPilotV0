import type { ComparisonWindow, RadarAxis, StatWindow } from "@/data/types";

/**
 * Opponent defensive ranks run 1 (toughest) to 30 (softest).
 * From this rank on, a matchup is shown as favourable for the player.
 */
export const SOFT_RANK_THRESHOLD = 20;

export function isSoftMatchup(rank: number): boolean {
  return rank >= SOFT_RANK_THRESHOLD;
}

/** The mirror of the soft threshold: up to this rank, the opponent is among the toughest. */
export const TOUGH_RANK_THRESHOLD = 11;

export function isToughMatchup(rank: number): boolean {
  return rank <= TOUGH_RANK_THRESHOLD;
}

export const STAT_WINDOWS: readonly StatWindow[] = ["l3", "l5", "season"];

/** Team comparison's sample switch, in order. */
export const COMPARISON_WINDOWS: readonly ComparisonWindow[] = ["l3", "l5", "l10", "l20", "season", "prior"];

export type RecentComparisonWindow = "l3" | "l5" | "l10" | "l20";

/** How many of the club's latest games each recent window takes. */
export const COMPARISON_WINDOW_GAMES: Record<RecentComparisonWindow, number> = { l3: 3, l5: 5, l10: 10, l20: 20 };

// --- Radar -----------------------------------------------------------------

export const RADAR_AXES: readonly { id: RadarAxis; label: string }[] = [
  { id: "off", label: "OFF" },
  { id: "def", label: "DEF" },
  { id: "pace", label: "PACE" },
  { id: "threes", label: "3PM" },
  { id: "reb", label: "REB" },
  { id: "tov", label: "TOV" },
];
