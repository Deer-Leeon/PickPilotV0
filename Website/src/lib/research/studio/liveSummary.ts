import { namesMatch, type LiveBoxRow, type LiveLeadPoint, type LivePeriodScore, type LiveRun, type LiveScore } from "./mockupLive";

/** One player on a club's saved lineup for the game. */
export interface LiveRosterEntry {
  name: string;
  starter: boolean;
}

/** Both clubs' saved lineups. Null on the tape when none was saved. */
export interface LiveRosters {
  away: LiveRosterEntry[];
  home: LiveRosterEntry[];
}

export interface LiveScoringSummary {
  /** Every period, with a period the playhead has not reached left null. */
  rows: LivePeriodScore[];
  /** The score on the playhead, so the total always matches the score above. */
  total: LiveScore;
  leader: "away" | "home" | null;
}

/** The quarter-by-quarter (or half-by-half) table and its Total row. */
export function scoringSummary(periods: readonly LivePeriodScore[], score: LiveScore): LiveScoringSummary {
  const leader = score.away === null || score.home === null || score.away === score.home ? null : score.away > score.home ? "away" : "home";
  return { rows: [...periods], total: score, leader };
}

export interface LiveBoxGroups {
  /** Null when no lineup was saved, so nobody can be called a starter. */
  starters: LiveBoxRow[] | null;
  bench: LiveBoxRow[];
}

function blankRow(name: string, team: string): LiveBoxRow {
  return { name, team, pts: null, fgm: null, fga: null, fg3m: null, fg3a: null, ftm: null, fta: null, reb: null, ast: null, tov: null, stl: null, blk: null, min: null, plusMinus: null };
}

function byPoints(a: LiveBoxRow, b: LiveBoxRow): number {
  return (b.pts ?? -1) - (a.pts ?? -1) || a.name.localeCompare(b.name);
}

function onRoster(roster: readonly LiveRosterEntry[], name: string): LiveRosterEntry | undefined {
  return roster.find((entry) => namesMatch(entry.name, name));
}

/**
 * One club's box, split into its saved starters and the bench. The saved
 * lineup decides a rostered player's club. A player named on the plays but
 * not on either lineup goes to the bench of the club the plays give him. A
 * starter not on the tape yet keeps his row with blank figures.
 */
export function boxGroups(rows: readonly LiveBoxRow[], rosters: LiveRosters | null, side: "away" | "home", club: string): LiveBoxGroups {
  if (!rosters) return { starters: null, bench: rows.filter((row) => row.team === club).sort(byPoints) };
  const own = rosters[side];
  const other = rosters[side === "away" ? "home" : "away"];
  const mine = rows.filter((row) => (onRoster(own, row.name) ? true : !onRoster(other, row.name) && row.team === club));
  const starters = own
    .filter((entry) => entry.starter)
    .map((entry) => {
      const row = mine.find((candidate) => namesMatch(candidate.name, entry.name));
      return row ? { ...row, team: club } : blankRow(entry.name, club);
    })
    .sort(byPoints);
  const bench = mine
    .filter((row) => !onRoster(own, row.name)?.starter)
    .map((row) => ({ ...row, team: club }))
    .sort(byPoints);
  return { starters, bench };
}

/** The lead from one club's side: positive while that club leads. */
export function clubLead(points: readonly LiveLeadPoint[], side: "away" | "home"): LiveLeadPoint[] {
  return side === "away" ? [...points] : points.map((point) => ({ ...point, margin: -point.margin }));
}

/** The largest run, the earliest on a tie. Null with no run. */
export function biggestRun(runs: readonly LiveRun[]): LiveRun | null {
  return runs.reduce<LiveRun | null>((best, run) => (best === null || run.points > best.points ? run : best), null);
}

/** The scoring play closest in time to a spot on the chart, the earlier on a tie. */
export function nearestPoint(points: readonly LiveLeadPoint[], elapsed: number): LiveLeadPoint | null {
  return points.reduce<LiveLeadPoint | null>(
    (best, point) => (best === null || Math.abs(point.elapsed - elapsed) < Math.abs(best.elapsed - elapsed) ? point : best),
    null,
  );
}
