/**
 * Opponent ranks the box score can answer. 1 is the fewest points allowed.
 * A rank uses only games played before that date.
 */

import { enteringValueRanks, enteringValueRankWindows, rankBefore, type RankWindow, type TeamNight } from "./oppFilterRanks";

export type DefenseGroup = "guards" | "wings" | "bigs";

/** Guards, forwards, or centers. The box score does not split guards into points and shooting. */
export function defenseGroup(position: string): DefenseGroup {
  const key = position.trim().toUpperCase();
  if (key === "PG" || key === "SG" || key === "G" || key.startsWith("G-") || key.startsWith("G/")) return "guards";
  if (key === "C" || key.startsWith("C")) return "bigs";
  return "wings";
}

export function defenseGroupLabel(group: DefenseGroup): string {
  if (group === "guards") return "guards";
  if (group === "bigs") return "centers";
  return "forwards";
}

/** One team's points allowed to a position group on one night. */
export interface GroupPointsNight {
  date: string;
  team: string;
  points: number;
}

const asValues = (nights: readonly GroupPointsNight[]): TeamNight[] => nights.map(({ date, team, points }) => ({ date, team, value: points }));

/**
 * Each team's rank entering that date.
 * The key is `date|team`. Ties share the better rank. A team, or a date, with too small a sample is left out.
 * `recent` ranks from that many latest games, and a team needs the full window.
 */
export function enteringRanks(nights: readonly GroupPointsNight[], minGames?: number, minTeams?: number, recent?: number): Map<string, number> {
  return enteringValueRanks(asValues(nights), minGames, minTeams, recent);
}

/** All, L5, L10 and L15 ranks from one walk of the nights, for every club-night in `games` as well. */
export function enteringRankWindows(nights: readonly GroupPointsNight[], games?: readonly { date: string; team: string }[], minGames?: number, minTeams?: number): Record<RankWindow, Map<string, number>> {
  return enteringValueRankWindows(asValues(nights), games, minGames, minTeams);
}

/** Rank entering a date that may have no game of its own, from nights already played. */
export function pointsRankBefore(nights: readonly GroupPointsNight[], date: string, team: string, minGames?: number, minTeams?: number, recent?: number): number | null {
  return rankBefore(asValues(nights), date, team, minGames, minTeams, recent);
}
