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

/**
 * Each team's rank entering that date.
 * The key is `date|team`. Ties share the better rank. A team, or a date, with too small a sample is left out.
 */
export function enteringRanks(nights: readonly GroupPointsNight[], minGames = MIN_RANK_GAMES, minTeams = MIN_RANKED_TEAMS): Map<string, number> {
  const byDate = new Map<string, GroupPointsNight[]>();
  for (const night of nights) {
    const list = byDate.get(night.date);
    if (list) list.push(night);
    else byDate.set(night.date, [night]);
  }
  const totals = new Map<string, { games: number; points: number }>();
  const ranks = new Map<string, number>();
  for (const date of [...byDate.keys()].sort()) {
    const qualified: { team: string; perGame: number }[] = [];
    for (const [team, total] of totals) {
      if (total.games >= minGames) qualified.push({ team, perGame: total.points / total.games });
    }
    if (qualified.length >= minTeams) {
      for (const night of byDate.get(date) ?? []) {
        const mine = qualified.find((row) => row.team === night.team);
        if (!mine) continue;
        ranks.set(`${date}|${night.team}`, qualified.filter((row) => row.perGame < mine.perGame).length + 1);
      }
    }
    for (const night of byDate.get(date) ?? []) {
      const total = totals.get(night.team) ?? { games: 0, points: 0 };
      total.games += 1;
      total.points += night.points;
      totals.set(night.team, total);
    }
  }
  return ranks;
}
