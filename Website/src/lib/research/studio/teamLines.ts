import type { ComparisonWindow, RankedValue, TeamProfile, TeamStatKey, TeamWindowProfile } from "@/data/types";
import { COMPARISON_WINDOW_GAMES } from "../matchup";
import { rankBar } from "./scoringEdge";

/** The stats one club's offense meets the other's defense on. Pace is neither side's, so it stays out. */
export const LINE_STATS: readonly { key: TeamStatKey; label: string; percent: boolean }[] = [
  { key: "pts", label: "Points", percent: false },
  { key: "fgPct", label: "FG%", percent: true },
  { key: "fg3Pct", label: "3P%", percent: true },
  { key: "reb", label: "Rebounds", percent: false },
  { key: "ast", label: "Assists", percent: false },
  { key: "tov", label: "Turnovers", percent: false },
];

/** Team comparison's two views: the radar with the rank rows, or one offense against the other defense. */
export const COMPARISON_VIEWS = ["radar", "lines"] as const;
export type ComparisonView = (typeof COMPARISON_VIEWS)[number];

export const COMPARISON_VIEW_LABELS: Record<ComparisonView, string> = { radar: "Radar", lines: "Lines" };

export type LineSide = "offense" | "defense";

/** One stat: what the attacking club produces against what the defending club allows. */
export interface TeamLine {
  key: TeamStatKey;
  label: string;
  percent: boolean;
  offense: RankedValue;
  defense: RankedValue;
  /** The side with the better league rank, and the bar's reach as a percent of its half. Null on equal ranks. */
  edge: { side: LineSide; width: number } | null;
}

/**
 * The attacker's offense against the defender's defense, one row per stat.
 * Rank 1 is the best on both sides: the best offense, and the defense that allows
 * least (for turnovers, forces most). The saved profiles store a missing average
 * as 0, so a row with a 0 on either side is left out rather than drawn as 0.
 */
export function teamLines(offense: TeamWindowProfile, defense: TeamWindowProfile): TeamLine[] {
  return LINE_STATS.flatMap((stat): TeamLine[] => {
    const mine = offense.offense[stat.key];
    const theirs = defense.defense[stat.key];
    if (!mine || !theirs || mine.value === 0 || theirs.value === 0) return [];
    const bar = rankBar(mine.rank, theirs.rank);
    return [
      {
        ...stat,
        offense: mine,
        defense: theirs,
        edge: bar ? { side: bar.side === "away" ? "offense" : "defense", width: bar.width } : null,
      },
    ];
  });
}

/**
 * Why a comparison sample cannot be drawn, naming the club that is short, or
 * null when both clubs have it. `label` is the switch's name for the sample.
 */
export function comparisonGap(
  away: { abbr: string; profile: TeamProfile },
  home: { abbr: string; profile: TeamProfile },
  window: ComparisonWindow,
  label: string,
): string | null {
  const short = [away, home].filter((club) => club.profile[window] === null).map((club) => club.abbr);
  if (short.length === 0 || window === "season") return null;
  if (window === "prior") return short.length === 2 ? `No ${label} season saved for either club.` : `No ${label} season saved for ${short[0]}.`;
  const games = COMPARISON_WINDOW_GAMES[window];
  return short.length === 2 ? `Neither club has ${games} games this season.` : `Not enough games for ${label}: ${short[0]} has fewer than ${games} this season.`;
}

/** "BOS offense has the edge in 4 of 6." Null when no row could be compared. */
export function linesSummary(offenseName: string, defenseName: string, lines: readonly TeamLine[]): string | null {
  if (lines.length === 0) return null;
  const offense = lines.filter((line) => line.edge?.side === "offense").length;
  const defense = lines.filter((line) => line.edge?.side === "defense").length;
  if (offense === defense) return `${offenseName} offense and ${defenseName} defense split the ${lines.length} rows.`;
  return offense > defense
    ? `${offenseName} offense has the edge in ${offense} of ${lines.length}.`
    : `${defenseName} defense has the edge in ${defense} of ${lines.length}.`;
}
