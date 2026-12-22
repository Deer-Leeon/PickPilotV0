import type { InjuryReportEntry, Team } from "@/data/types";

/** One club's rows from the saved injury report. */
export interface MockupInjuryClub {
  team: Team;
  entries: InjuryReportEntry[];
}

/**
 * Both clubs' injury reports for one of the five players, on the game Health uses.
 * `saved` is false when that game has no report: a final, or no report on file.
 */
export interface MockupInjuries {
  playerId: string;
  away: MockupInjuryClub | null;
  home: MockupInjuryClub | null;
  /** Which side is his club. Null when there is no game. */
  side: "away" | "home" | null;
  gameDate: string | null;
  saved: boolean;
}
