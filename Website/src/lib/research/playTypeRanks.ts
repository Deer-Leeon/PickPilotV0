/**
 * How each club defends one kind of play over a whole regular season. 1 allows
 * the fewest points a possession. The source has season totals only, so a
 * game's rank covers the full season, including games played after it.
 */
import { packRanks, unpackRanks } from "./oppFilterRanks";

export const PLAY_TYPE_KEYS = ["pnrHandler", "iso", "transition", "spotUp", "handoff", "postUp", "putback", "offScreen"] as const;
export type PlayTypeKey = (typeof PLAY_TYPE_KEYS)[number];
export type PlayTypeRanks = Record<PlayTypeKey, number | null>;

/** Off removes all eight chips and the suggested one from the site. */
export const SHOW_PLAY_TYPES = true;

/** Every club needs this many possessions of a type before anyone is ranked on it. */
export const MIN_PLAY_POSSESSIONS = 30;
const LEAGUE_TEAMS = 30;

export interface PlayTypeDefense {
  season: number;
  team: string;
  playType: PlayTypeKey;
  /** Possessions faced, and points allowed on them. */
  poss: number;
  points: number;
}

/** Packed ranks for each club in one season. A club with nothing ranked is absent. */
export function playTypeRanks(rows: readonly PlayTypeDefense[], season: number): Map<string, string> {
  const ranks = new Map<string, Partial<PlayTypeRanks>>();
  for (const key of PLAY_TYPE_KEYS) {
    const league = rows.filter((row) => row.season === season && row.playType === key && row.poss >= MIN_PLAY_POSSESSIONS);
    if (new Set(league.map((row) => row.team)).size < LEAGUE_TEAMS) continue;
    for (const mine of league) {
      const better = league.filter((row) => row.points / row.poss < mine.points / mine.poss).length;
      ranks.set(mine.team, { ...ranks.get(mine.team), [key]: better + 1 });
    }
  }
  return new Map([...ranks].map(([team, mine]) => [team, packRanks(PLAY_TYPE_KEYS, mine)]));
}

export function unpackPlayRanks(packed: string | undefined): PlayTypeRanks {
  return unpackRanks(PLAY_TYPE_KEYS, packed);
}
