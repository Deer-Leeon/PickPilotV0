import type { MatchupSample, Player, SampleLine, Team } from "@/data/types";
import { matchupSamples } from "@/lib/research/matchupSamples";
import { namesMatch } from "./mockupLive";

/** Fewer saved games than this and a club's figure stays blank. */
export const MIN_GAMES = 3;

/** One finished game from one club's side. */
export interface CollegeFinal {
  gameId: string;
  startsAt: string;
  score: number;
  opponentScore: number;
}

/** One saved college box-score row. A missing figure stays null. */
export interface CollegeBoxRow {
  gameId: string;
  playerId: string;
  name: string;
  position: string;
  min: number | null;
  pts: number | null;
  reb: number | null;
  ast: number | null;
  fg3m: number | null;
  starter: boolean | null;
}

/** A per-game figure and how many games it is over. Null below `MIN_GAMES`, never 0. */
export interface CollegeFigure {
  value: number | null;
  games: number;
}

export type CollegeStatKey = "pts" | "allowed" | "margin" | "reb" | "ast" | "fg3m";
export type CollegeClubFigures = Record<CollegeStatKey, CollegeFigure>;

/** The comparison's rows. `scale` is the gap that fills a half bar. Points allowed is better lower. */
export const COLLEGE_STATS: readonly { key: CollegeStatKey; label: string; scale: number; lowerBetter: boolean }[] = [
  { key: "pts", label: "Points", scale: 15, lowerBetter: false },
  { key: "allowed", label: "Allowed", scale: 15, lowerBetter: true },
  { key: "margin", label: "Margin", scale: 20, lowerBetter: false },
  { key: "reb", label: "Rebounds", scale: 10, lowerBetter: false },
  { key: "ast", label: "Assists", scale: 8, lowerBetter: false },
  { key: "fg3m", label: "Threes", scale: 5, lowerBetter: false },
];

export interface CollegeStarter {
  /** The feed's position letters, kept as saved. */
  player: Pick<Player, "id" | "name" | "headshotKey"> & { position: string };
  /** Sample averages from the games before this final. An empty sample is blank, never 0. */
  samples: Record<MatchupSample, SampleLine>;
}

/** One of the club's games, for a starter's sample. */
export interface CollegeStarterGame {
  gameId: string;
  startsAt: string;
  opponentAbbr: string;
}

export type StarterSource = "flag" | "tape" | "minutes";

export interface CollegeLineupClub {
  team: Team;
  starters: CollegeStarter[];
  figures: CollegeClubFigures;
  /** How the five were named. Absent when the gallery used flags only. */
  startersFrom?: StarterSource | null;
}

/**
 * Both clubs in one of the five players' latest final: each club's starters in it,
 * and its per-game figures from the saved games before it. Null clubs mean no saved final.
 */
export interface MockupCbbLineups {
  playerId: string;
  away: CollegeLineupClub | null;
  home: CollegeLineupClub | null;
  /** Which side is his club. Null when there is no final. */
  side: "away" | "home" | null;
  gameDate: string | null;
}

function figure(values: readonly number[]): CollegeFigure {
  if (values.length < MIN_GAMES) return { value: null, games: values.length };
  return { value: values.reduce((sum, value) => sum + value, 0) / values.length, games: values.length };
}

function played(row: CollegeBoxRow): boolean {
  return row.min !== null && row.min > 0;
}

/** The club's total for one game, or null when a player who played has no figure for it. */
function gameTotal(rows: readonly CollegeBoxRow[], key: "reb" | "ast" | "fg3m"): number | null {
  const lines = rows.filter(played);
  if (lines.length === 0) return null;
  let total = 0;
  for (const line of lines) {
    const value = line[key];
    if (value === null) return null;
    total += value;
  }
  return total;
}

/**
 * Per-game figures over the club's finals that tipped before `beforeStartsAt`.
 * Points, allowed and margin come from the finals. Rebounds, assists and threes
 * are club totals from the box rows of those finals; a game with no rows, or a
 * player who played with a blank figure, is left out of that figure.
 */
export function clubFigures(finals: readonly CollegeFinal[], rows: readonly CollegeBoxRow[], beforeStartsAt: string): CollegeClubFigures {
  const earlier = finals.filter((game) => game.startsAt < beforeStartsAt);
  const byGame = new Map<string, CollegeBoxRow[]>();
  for (const row of rows) {
    const list = byGame.get(row.gameId);
    if (list) list.push(row);
    else byGame.set(row.gameId, [row]);
  }
  const box = (key: "reb" | "ast" | "fg3m") =>
    figure(
      earlier.flatMap((game) => {
        const total = gameTotal(byGame.get(game.gameId) ?? [], key);
        return total === null ? [] : [total];
      }),
    );
  return {
    pts: figure(earlier.map((game) => game.score)),
    allowed: figure(earlier.map((game) => game.opponentScore)),
    margin: figure(earlier.map((game) => game.score - game.opponentScore)),
    reb: box("reb"),
    ast: box("ast"),
    fg3m: box("fg3m"),
  };
}

export interface CollegeCompareRow {
  key: CollegeStatKey;
  label: string;
  away: CollegeFigure;
  home: CollegeFigure;
  /** The better side and the bar's reach as a percent of its half. Null when a side is blank or the two read the same. */
  edge: { side: "away" | "home"; width: number } | null;
}

function tenth(value: number): number {
  return Math.round(value * 10) / 10;
}

/** One row per stat. Two figures that read the same to a tenth draw no bar. */
export function compareRows(away: CollegeClubFigures, home: CollegeClubFigures): CollegeCompareRow[] {
  return COLLEGE_STATS.map((stat) => {
    const left = away[stat.key];
    const right = home[stat.key];
    let edge: CollegeCompareRow["edge"] = null;
    if (left.value !== null && right.value !== null) {
      const gap = tenth(left.value) - tenth(right.value);
      if (Math.abs(gap) >= 0.05) {
        const awayBetter = stat.lowerBetter ? gap < 0 : gap > 0;
        edge = { side: awayBetter ? "away" : "home", width: Math.min(100, Math.round((Math.abs(gap) / stat.scale) * 100)) };
      }
    }
    return { key: stat.key, label: stat.label, away: left, home: right, edge };
  });
}

/** "TEX has the edge in 4 of 6." Only rows with both figures count. Null when none has. */
export function compareSummary(awayAbbr: string, homeAbbr: string, rows: readonly CollegeCompareRow[]): string | null {
  const compared = rows.filter((row) => row.away.value !== null && row.home.value !== null);
  if (compared.length === 0) return null;
  const away = compared.filter((row) => row.edge?.side === "away").length;
  const home = compared.filter((row) => row.edge?.side === "home").length;
  if (away === home) return `${awayAbbr} and ${homeAbbr} split the ${compared.length} rows.`;
  return away > home ? `${awayAbbr} has the edge in ${away} of ${compared.length}.` : `${homeAbbr} has the edge in ${home} of ${compared.length}.`;
}

function positionOrder(position: string): number {
  const first = position.trim().toUpperCase()[0];
  return first === "G" ? 0 : first === "F" ? 1 : first === "C" ? 2 : 3;
}

/**
 * The rows the feed flagged as starters, guards then forwards then centers,
 * then by points. Ids carry the gallery's `cbb-` prefix.
 */
export function startersOf(rows: readonly CollegeBoxRow[]): Omit<CollegeStarter, "samples">[] {
  return namedStarters(rows.filter((row) => row.starter === true));
}

function namedStarters(rows: readonly CollegeBoxRow[]): Omit<CollegeStarter, "samples">[] {
  return [...rows]
    .sort((a, b) => positionOrder(a.position) - positionOrder(b.position) || (b.pts ?? -1) - (a.pts ?? -1) || a.name.localeCompare(b.name))
    .map((row) => ({
      player: { id: `cbb-${row.playerId}`, name: row.name, position: row.position, headshotKey: null },
    }));
}

function playedMinutes(row: CollegeBoxRow): boolean {
  return row.min !== null && row.min > 0;
}

/**
 * Names from the tape before the first substitution, when that names five.
 * A tape that never names five leaves the floor unknown.
 */
export function openingFloor(plays: readonly { type: string; team: string | null; names: readonly string[] }[], teamAbbr: string): string[] | null {
  const names: string[] = [];
  for (const play of plays) {
    if (play.type === "Substitution") break;
    if (play.team !== teamAbbr) continue;
    for (const name of play.names) {
      if (name && !names.includes(name)) names.push(name);
    }
  }
  return names.length === 5 ? names : null;
}

/**
 * The five to draw. Flags first, then the tape's opening floor, then the five
 * with the most minutes. A missing minute cannot enter that five. Null when
 * none of those can name five.
 */
export function collegeStarters(
  rows: readonly CollegeBoxRow[],
  tapeNames: readonly string[] | null,
): { starters: Omit<CollegeStarter, "samples">[]; from: StarterSource } | null {
  if (rows.some((row) => row.starter === true)) {
    const flagged = startersOf(rows);
    return flagged.length > 0 ? { starters: flagged, from: "flag" } : null;
  }
  if (tapeNames && tapeNames.length === 5) {
    const matched = tapeNames.flatMap((name) => {
      const row = rows.find((entry) => namesMatch(entry.name, name));
      return row ? [row] : [];
    });
    if (matched.length === 5) return { starters: namedStarters(matched), from: "tape" };
  }
  const byMinutes = rows.filter(playedMinutes).sort((a, b) => (b.min ?? -1) - (a.min ?? -1) || a.name.localeCompare(b.name));
  if (byMinutes.length < 5) return null;
  return { starters: namedStarters(byMinutes.slice(0, 5)), from: "minutes" };
}

/**
 * A starter's H2H, L5, L10, L20 and season averages from the games before this final.
 * The final itself, a game he missed, and a game with a blank points, rebounds or
 * assists figure stay out. H2H keeps only earlier meetings with the other club.
 * An empty sample is blank, never 0.
 */
export function starterSamples(
  playerId: string,
  rows: readonly CollegeBoxRow[],
  games: readonly CollegeStarterGame[],
  beforeStartsAt: string,
  opponentAbbr: string,
): Record<MatchupSample, SampleLine> {
  const byGame = new Map(rows.filter((row) => row.playerId === playerId).map((row) => [row.gameId, row]));
  const earlier = [...games].filter((game) => game.startsAt < beforeStartsAt).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const current = earlier.flatMap((game) => {
    const row = byGame.get(game.gameId);
    if (!row || !played(row) || row.pts === null || row.reb === null || row.ast === null) return [];
    return [{ opponentAbbr: game.opponentAbbr, pts: row.pts, reb: row.reb, ast: row.ast }];
  });
  return matchupSamples(current, [], opponentAbbr);
}
