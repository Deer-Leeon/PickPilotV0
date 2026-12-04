import { parseAsStringLiteral } from "nuqs";
import { STAT_WINDOWS } from "@/lib/research/matchup";
import { ROTATIONS } from "@/lib/routes";

/**
 * URL state for the game pages. Defaults are left out of the URL, so a plain
 * link shows the season view and a shared link reproduces what the sender saw.
 *
 *   ?window=l5        stat window (l3 | l5 | season), on Lineups and Team comparison
 *   ?rotation=full    which players Lineups lists (starters | full)
 *   ?dir=home         which offense the stat bars follow (away | home)
 */
export const OFFENSE_SIDES = ["away", "home"] as const;
export type OffenseSide = (typeof OFFENSE_SIDES)[number];

export const gameParsers = {
  window: parseAsStringLiteral(STAT_WINDOWS).withDefault("season"),
  rotation: parseAsStringLiteral(ROTATIONS).withDefault("starters"),
  dir: parseAsStringLiteral(OFFENSE_SIDES).withDefault("away"),
};
