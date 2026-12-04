import type { GameRosters } from "@/data/types";
import type { GameSection, Rotation } from "@/lib/routes";
import { standOutTargets } from "../standOuts/targets";

export interface MatchupReveal {
  section: GameSection;
  /** Set when the spot is only listed in that rotation. */
  rotation?: Rotation;
}

/**
 * The Broadcast Matchup section that shows a stand-out's spot: a price is on
 * Odds, an injury on Injuries, a player in the Lineups strips (a bench player
 * only in the full rotation). A team is marked on Odds, Injuries and Lineups
 * alike, so it needs no switch. Null when the key is none of these.
 */
export function matchupSectionForTarget(target: string, rosters: GameRosters): MatchupReveal | null {
  if (target.startsWith("offer:")) return { section: "odds" };
  if (target.startsWith("injury:")) return { section: "injuries" };
  if (!target.startsWith("player:")) return null;
  const sides = [rosters.away, rosters.home];
  if (sides.some((roster) => roster.starters.some((entry) => standOutTargets.player(entry.player.id) === target))) return { section: "lineups" };
  if (sides.some((roster) => roster.bench.some((entry) => standOutTargets.player(entry.player.id) === target))) return { section: "lineups", rotation: "full" };
  return null;
}
