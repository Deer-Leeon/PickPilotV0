/**
 * Opponent ranks the box score can answer. 1 is the fewest points allowed.
 * A rank uses only games played before that date.
 */

export type DefenseGroup = "guards" | "wings" | "bigs";

/** Guards, forwards, or centers. The box score does not split guards into points and shooting. */
export function defenseGroup(position: string): DefenseGroup {
  const key = position.trim().toUpperCase();
  if (key === "PG" || key === "SG" || key === "G" || key.startsWith("G-") || key.startsWith("G/")) return "guards";
  if (key === "C" || key.startsWith("C")) return "bigs";
  return "wings";
}

export function defenseGroupLabel(group: DefenseGroup): string {
  if (group === "guards") return "guards";
  if (group === "bigs") return "centers";
  return "forwards";
}

/** One team's points allowed to a position group on one night. */
export interface GroupPointsNight {
  date: string;
  team: string;
  points: number;
}

/** A team needs this many earlier games before its rank is real. */
const MIN_RANK_GAMES = 5;

/** The bands are tens, so a shorter league is not ranked. */
const MIN_RANKED_TEAMS = 15;

function sampleOf(values: readonly number[], recent: number | undefined, minGames: number): number | null {
  const slice = recent ? values.slice(-recent) : values;
  const need = recent ?? minGames;
  if (slice.length < need) return null;
  return slice.reduce((sum, value) => sum + value, 0) / slice.length;
}

function rankQualified(qualified: readonly { team: string; mean: number }[], team: string): number | null {
  const mine = qualified.find((row) => row.team === team);
  if (!mine) return null;
  return qualified.filter((row) => row.mean < mine.mean).length + 1;
}

/**
 * Each team's rank entering that date.
 * The key is `date|team`. Ties share the better rank. A team, or a date, with too small a sample is left out.
 * `recent` ranks from that many latest games, and a team needs the full window.
 */
export function enteringRanks(
  nights: readonly GroupPointsNight[],
  minGames = MIN_RANK_GAMES,
  minTeams = MIN_RANKED_TEAMS,
  recent?: number,
): Map<string, number> {
  const byDate = new Map<string, GroupPointsNight[]>();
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
      values.push(night.points);
      history.set(night.team, values);
    }
  }
  return ranks;
}

const WINDOW_RECENT: Record<"all" | "l5" | "l10" | "l15", number | undefined> = { all: undefined, l5: 5, l10: 10, l15: 15 };

/** All, L5, L10 and L15 ranks from one walk of the nights. */
export function enteringRankWindows(
  nights: readonly GroupPointsNight[],
  minGames = MIN_RANK_GAMES,
  minTeams = MIN_RANKED_TEAMS,
): Record<"all" | "l5" | "l10" | "l15", Map<string, number>> {
  const byDate = new Map<string, GroupPointsNight[]>();
  for (const night of nights) {
    const list = byDate.get(night.date);
    if (list) list.push(night);
    else byDate.set(night.date, [night]);
  }
  const history = new Map<string, number[]>();
  const ranks = { all: new Map<string, number>(), l5: new Map<string, number>(), l10: new Map<string, number>(), l15: new Map<string, number>() };
  for (const date of [...byDate.keys()].sort()) {
    for (const window of ["all", "l5", "l10", "l15"] as const) {
      const recent = WINDOW_RECENT[window];
      const qualified: { team: string; mean: number }[] = [];
      for (const [team, values] of history) {
        const mean = sampleOf(values, recent, recent ?? minGames);
        if (mean !== null) qualified.push({ team, mean });
      }
      if (qualified.length >= minTeams) {
        for (const night of byDate.get(date) ?? []) {
          const rank = rankQualified(qualified, night.team);
          if (rank !== null) ranks[window].set(`${date}|${night.team}`, rank);
        }
      }
    }
    for (const night of byDate.get(date) ?? []) {
      const values = history.get(night.team) ?? [];
      values.push(night.points);
      history.set(night.team, values);
    }
  }
  return ranks;
}

/** Rank entering a date that may have no game of its own, from nights already played. */
export function pointsRankBefore(
  nights: readonly GroupPointsNight[],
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
    values.push(night.points);
    history.set(night.team, values);
  }
  const qualified = [...history.entries()].flatMap(([name, values]) => {
    const mean = sampleOf(values, recent, minGames);
    return mean === null ? [] : [{ team: name, mean }];
  });
  if (qualified.length < minTeams) return null;
  return rankQualified(qualified, team);
}
