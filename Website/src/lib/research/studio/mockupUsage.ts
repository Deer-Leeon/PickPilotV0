import type { Team } from "@/data/types";
import { clubMates, type CastLine, type MockupMate } from "./mockupCast";

/** One club's season totals per player, and how many saved games they cover. */
export interface MockupUsageClub {
  team: Team;
  /** AP rank before tip. Null when the club was unranked or no earlier poll was saved. */
  rank?: number | null;
  mates: MockupMate[];
  games: number;
  /** False when the club has no saved box. Absent on the gallery, which only draws clubs with boxes. */
  saved?: boolean;
}

/**
 * Both clubs in one of the five college players' next game, each over its
 * saved season, for the side-by-side donut. Null clubs mean there is no game.
 */
export interface MockupUsage {
  playerId: string;
  away: MockupUsageClub | null;
  home: MockupUsageClub | null;
  /** Which side is his club. Null when there is no game. */
  side: "away" | "home" | null;
  gameDate: string | null;
}

/**
 * The club's totals from its played lines. A club plays once a day, so the
 * games are the distinct dates. No saved lines is no mates and no games, never zeros.
 */
export function usageClub(team: Team, lines: readonly CastLine[]): MockupUsageClub {
  const own = lines.filter((line) => line.team === team.abbr);
  return { team, mates: clubMates(own, team.abbr), games: new Set(own.map((line) => line.date)).size };
}
