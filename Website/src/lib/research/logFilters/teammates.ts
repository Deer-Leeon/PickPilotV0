import type { StatId } from "@/data/types";
import { average } from "../sample";
import { getStatValue, type BoxScoreStats } from "../stats";
import { teammatePlayed, teammateSat } from "../teammates";
import type { LogFilterChoice } from "./choice";
import type { LogGame } from "./definitions";

export function outOf(id: string): string | null {
  const match = /^out:([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(id);
  return match ? match[1]! : null;
}

export function withOf(id: string): string | null {
  const match = /^with:([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(id);
  return match ? match[1]! : null;
}

/** The teammate a With or Without token names. */
export function teammateOf(id: string): { id: string; side: "with" | "without" } | null {
  const without = outOf(id);
  if (without) return { id: without, side: "without" };
  const withHim = withOf(id);
  return withHim ? { id: withHim, side: "with" } : null;
}

export type TeammateSide = "any" | "with" | "without";

export function teammateSide(chips: readonly string[], id: string): TeammateSide {
  if (chips.includes(`with:${id}`)) return "with";
  if (chips.includes(`out:${id}`)) return "without";
  return "any";
}

/** Sets one teammate to Any, With or Without. The other side for that teammate comes off. */
export function setTeammateSide(choice: LogFilterChoice, id: string, side: TeammateSide): LogFilterChoice {
  const kept = choice.chips.filter((chip) => teammateOf(chip)?.id !== id);
  if (side === "any") return { ...choice, chips: kept };
  return { ...choice, chips: [...kept, side === "with" ? `with:${id}` : `out:${id}`] };
}

/** Both sides need this many games before the swing is a real difference. */
const MIN_SWING_GAMES = 2;

/**
 * His average without the teammate, minus his average with him.
 * Null until both sides have two games.
 */
export function teammateSwing<T extends LogGame & BoxScoreStats>(games: readonly T[], stat: StatId, teammateId: string): number | null {
  const split = teammateAverages(games, stat, teammateId);
  if (split.withoutGames < MIN_SWING_GAMES || split.withGames < MIN_SWING_GAMES || split.without === null || split.with === null) return null;
  return split.without - split.with;
}

export interface TeammateAverages {
  with: number | null;
  withGames: number;
  without: number | null;
  withoutGames: number;
}

/** His averages with and without the teammate. Games outside tenure sit on neither side. */
export function teammateAverages<T extends LogGame & BoxScoreStats>(games: readonly T[], stat: StatId, teammateId: string): TeammateAverages {
  const without: number[] = [];
  const together: number[] = [];
  for (const game of games) {
    const value = getStatValue(game, stat);
    if (value === null) continue;
    if (teammateSat(game, teammateId)) without.push(value);
    else if (teammatePlayed(game, teammateId)) together.push(value);
  }
  return { with: average(together), withGames: together.length, without: average(without), withoutGames: without.length };
}
