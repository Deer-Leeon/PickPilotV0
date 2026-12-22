import type { RotationPlayer, Team } from "@/data/types";
import type { LineupStanding } from "@/lib/research/expectedLineup";

/** One club's starters, each with his samples. */
export interface MockupLineupClub {
  team: Team;
  starters: RotationPlayer[];
}

/**
 * Both clubs' starters for one of the five players, on the game Health uses.
 * Null clubs mean the club has no saved game.
 */
export interface MockupLineups {
  playerId: string;
  away: MockupLineupClub | null;
  home: MockupLineupClub | null;
  /** Which side is his club. Null when there is no game. */
  side: "away" | "home" | null;
  gameDate: string | null;
  status: LineupStanding | null;
}
