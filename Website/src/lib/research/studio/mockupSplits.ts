import type { Team, TeamRecord } from "@/data/types";

export interface SplitGame {
  atHome: boolean;
  /** True or false when the flag was saved. Null when it was not. */
  neutral: boolean | null;
  score: number;
  opponentScore: number;
}

export interface VenueSplit {
  home: TeamRecord | null;
  road: TeamRecord | null;
  neutral: TeamRecord | null;
}

/** Points per game at each venue. Null where the club has no games there. */
export interface VenuePoints {
  home: number | null;
  road: number | null;
  neutral: number | null;
}

export type Venue = "home" | "road" | "neutral";

export interface MockupSplitsClub {
  team: Team;
  /** AP rank before tip. Null when the club was unranked or no earlier poll was saved. */
  rank?: number | null;
  home: TeamRecord | null;
  road: TeamRecord | null;
  neutral: TeamRecord | null;
  points: VenuePoints;
}

export interface MockupSplits {
  playerId: string;
  away: MockupSplitsClub | null;
  home: MockupSplitsClub | null;
  side: "away" | "home" | null;
  gameDate: string | null;
  /** The game's saved neutral-site flag. Null when the feed did not post it or there is no game. */
  neutral: boolean | null;
}

function empty(): { wins: number; losses: number } {
  return { wins: 0, losses: 0 };
}

function shown(tally: { wins: number; losses: number }): { wins: number; losses: number } | null {
  return tally.wins + tally.losses === 0 ? null : tally;
}

/**
 * Which venue a game counts for. Neutral is only a saved flag of true; home and
 * road only a flag of false. A missing flag, and a tie, count for no venue.
 */
export function venueOf(game: SplitGame): Venue | null {
  if (game.score === game.opponentScore || game.neutral === null) return null;
  if (game.neutral) return "neutral";
  return game.atHome ? "home" : "road";
}

/**
 * Home, road, and neutral records from saved games.
 * Neutral is only a game whose saved flag is true. A missing flag is left
 * out of neutral and is not guessed as home.
 */
export function venueSplits(games: readonly SplitGame[]): VenueSplit {
  const tally = { home: empty(), road: empty(), neutral: empty() };
  for (const game of games) {
    const venue = venueOf(game);
    if (!venue) continue;
    if (game.score > game.opponentScore) tally[venue].wins += 1;
    else tally[venue].losses += 1;
  }
  return { home: shown(tally.home), road: shown(tally.road), neutral: shown(tally.neutral) };
}

/** The club's own points per game at each venue, over the same games the records count. */
export function venuePoints(games: readonly SplitGame[]): VenuePoints {
  const totals = { home: { points: 0, games: 0 }, road: { points: 0, games: 0 }, neutral: { points: 0, games: 0 } };
  for (const game of games) {
    const venue = venueOf(game);
    if (!venue) continue;
    totals[venue].points += game.score;
    totals[venue].games += 1;
  }
  const mean = (venue: Venue) => (totals[venue].games === 0 ? null : totals[venue].points / totals[venue].games);
  return { home: mean("home"), road: mean("road"), neutral: mean("neutral") };
}
