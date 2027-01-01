/**
 * Opponent ranks the F3 filters read. 1 is the toughest matchup, or the
 * slowest pace. A rank uses only games played before that date.
 */

export const FILTER_RANK_KEYS = ["defRtg", "pace", "pullUp", "fg3a", "fta", "atb3", "mid", "paint", "ra"] as const;
export type FilterRankKey = (typeof FILTER_RANK_KEYS)[number];
export type FilterRanks = Record<FilterRankKey, number | null>;

/** How many recent games a ranking uses. All is every earlier game this season. */
export type RankWindow = "all" | "l5" | "l10" | "l15";
export const RANK_WINDOWS = ["all", "l5", "l10", "l15"] as const;
export const RANK_WINDOW_SIZE: Record<Exclude<RankWindow, "all">, number> = { l5: 5, l10: 10, l15: 15 };

const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz";
const NONE = "-";

/** A team needs this many earlier games before its rank is real. */
const MIN_RANK_GAMES = 5;
/** A shorter league is not ranked. */
const MIN_RANKED_TEAMS = 15;
/** Averages closer than this are the same figure, added up in a different order. */
const TIE = 1e-9;

export interface TeamNight {
  date: string;
  team: string;
  value: number;
}

export const EMPTY_FILTER_RANKS: FilterRanks = {
  defRtg: null,
  pace: null,
  pullUp: null,
  fg3a: null,
  fta: null,
  atb3: null,
  mid: null,
  paint: null,
  ra: null,
};

/** One character a rank, in the order of the keys. */
export function packRanks<K extends string>(keys: readonly K[], ranks: Partial<Record<K, number | null>>): string {
  return keys
    .map((key) => {
      const rank = ranks[key];
      return rank ? (ALPHABET[rank] ?? NONE) : NONE;
    })
    .join("");
}

/** One rank from a pack. A missing pack, or a mark that is not a rank, is null. */
export function rankAt<K extends string>(keys: readonly K[], packed: string | undefined, key: K): number | null {
  const rank = ALPHABET.indexOf(packed?.[keys.indexOf(key)] ?? NONE);
  return rank > 0 ? rank : null;
}

export function unpackRanks<K extends string>(keys: readonly K[], packed: string | undefined): Record<K, number | null> {
  return Object.fromEntries(keys.map((key) => [key, rankAt(keys, packed, key)])) as Record<K, number | null>;
}

export function packFilterRanks(ranks: FilterRanks): string {
  return packRanks(FILTER_RANK_KEYS, ranks);
}

export function unpackFilterRanks(packed: string | undefined): FilterRanks {
  return unpackRanks(FILTER_RANK_KEYS, packed);
}

export function rankWindowSize(window: RankWindow): number | undefined {
  return window === "all" ? undefined : RANK_WINDOW_SIZE[window];
}

function sampleOf(values: readonly number[], recent: number | undefined, minGames: number): number | null {
  const slice = recent ? values.slice(-recent) : values;
  const need = recent ?? minGames;
  if (slice.length < need) return null;
  return slice.reduce((sum, value) => sum + value, 0) / slice.length;
}

function rankQualified(qualified: readonly { team: string; mean: number }[], team: string): number | null {
  const mine = qualified.find((row) => row.team === team);
  if (!mine) return null;
  return qualified.filter((row) => mine.mean - row.mean > TIE).length + 1;
}

/**
 * Each team's rank entering that date. Lower values rank first.
 * The key is `date|team`. Ties share the better rank.
 * `recent` ranks from that many latest games, and a team needs the full window.
 */
export function enteringValueRanks(
  nights: readonly TeamNight[],
  minGames = MIN_RANK_GAMES,
  minTeams = MIN_RANKED_TEAMS,
  recent?: number,
): Map<string, number> {
  const byDate = new Map<string, TeamNight[]>();
  for (const night of nights) {
    const list = byDate.get(night.date);
    if (list) list.push(night);
    else byDate.set(night.date, [night]);
  }
  const history = new Map<string, number[]>();
  const ranks = new Map<string, number>();
  for (const date of [...byDate.keys()].sort()) {
    const qualified: { team: string; mean: number }[] = [];
    for (const [team, values] of history) {
      const mean = sampleOf(values, recent, minGames);
      if (mean !== null) qualified.push({ team, mean });
    }
    if (qualified.length >= minTeams) {
      for (const night of byDate.get(date) ?? []) {
        const rank = rankQualified(qualified, night.team);
        if (rank !== null) ranks.set(`${date}|${night.team}`, rank);
      }
    }
    for (const night of byDate.get(date) ?? []) {
      const values = history.get(night.team) ?? [];
      values.push(night.value);
      history.set(night.team, values);
    }
  }
  return ranks;
}

const WINDOW_RECENT: Record<RankWindow, number | undefined> = { all: undefined, l5: 5, l10: 10, l15: 15 };

/**
 * All, L5, L10 and L15 ranks from one walk of the nights. `games` names every
 * club-night to rank, so a club keeps its rank on a night it has no figure of
 * its own, such as one with no mid-range shots against it.
 */
export function enteringValueRankWindows(
  nights: readonly TeamNight[],
  games: readonly { date: string; team: string }[] = [],
  minGames = MIN_RANK_GAMES,
  minTeams = MIN_RANKED_TEAMS,
): Record<RankWindow, Map<string, number>> {
  const byDate = new Map<string, TeamNight[]>();
  for (const night of nights) {
    const list = byDate.get(night.date);
    if (list) list.push(night);
    else byDate.set(night.date, [night]);
  }
  const asked = new Map<string, Set<string>>();
  for (const { date, team } of [...nights, ...games]) asked.set(date, (asked.get(date) ?? new Set()).add(team));
  const history = new Map<string, number[]>();
  const ranks = { all: new Map<string, number>(), l5: new Map<string, number>(), l10: new Map<string, number>(), l15: new Map<string, number>() };
  for (const date of [...asked.keys()].sort()) {
    for (const window of RANK_WINDOWS) {
      const recent = WINDOW_RECENT[window];
      const qualified: { team: string; mean: number }[] = [];
      for (const [team, values] of history) {
        const mean = sampleOf(values, recent, recent ?? minGames);
        if (mean !== null) qualified.push({ team, mean });
      }
      if (qualified.length >= minTeams) {
        for (const team of asked.get(date) ?? []) {
          const rank = rankQualified(qualified, team);
          if (rank !== null) ranks[window].set(`${date}|${team}`, rank);
        }
      }
    }
    for (const night of byDate.get(date) ?? []) {
      const values = history.get(night.team) ?? [];
      values.push(night.value);
      history.set(night.team, values);
    }
  }
  return ranks;
}

/** Rank entering a date that may have no game of its own, from nights already played. */
export function rankBefore(
  nights: readonly TeamNight[],
  date: string,
  team: string,
  minGames = MIN_RANK_GAMES,
  minTeams = MIN_RANKED_TEAMS,
  recent?: number,
): number | null {
  const history = new Map<string, number[]>();
  for (const night of nights) {
    if (night.date >= date) continue;
    const values = history.get(night.team) ?? [];
    values.push(night.value);
    history.set(night.team, values);
  }
  const qualified = [...history.entries()].flatMap(([name, values]) => {
    const mean = sampleOf(values, recent, minGames);
    return mean === null ? [] : [{ team: name, mean }];
  });
  if (qualified.length < minTeams) return null;
  return rankQualified(qualified, team);
}
