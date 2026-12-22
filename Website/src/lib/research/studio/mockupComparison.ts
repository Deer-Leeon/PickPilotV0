import type { Team, TeamProfile } from "@/data/types";

/** One club in the gallery's Team comparison, with its saved averages and league ranks. */
export interface MockupComparisonClub {
  team: Team;
  profile: TeamProfile;
}

/**
 * Both clubs' team profiles for one of the five players, on the game Health uses.
 * A club with no saved averages is null, and so is everything when there is no game.
 */
export interface MockupComparison {
  playerId: string;
  away: MockupComparisonClub | null;
  home: MockupComparisonClub | null;
  /** Which side is his club. Null when there is no game. */
  side: "away" | "home" | null;
  gameDate: string | null;
}
