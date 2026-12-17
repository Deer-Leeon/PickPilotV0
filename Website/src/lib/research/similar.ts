import type { SimilarPlayerComp } from "@/data/types";
import { computeHitRate, type HitRate } from "./hitRate";
import { average } from "./sample";

export interface CompResult extends SimilarPlayerComp {
  /** actual - line */
  diff: number;
  /** diff as a fraction of the line */
  diffPct: number;
  hit: boolean;
}

export interface CompSummary {
  rows: CompResult[];
  /** Mean of actual - line, or null with no comps. */
  averageDiff: number | null;
  /** Mean of the per-row percentage differences. */
  averageDiffPct: number | null;
  hitRate: HitRate;
}

/** Enough decided games to say what the defense did. Pushes do not count. */
const MIN_DEFENSE_GAMES = 3;
/** The reading lists the most recent games and stops here. */
const MAX_DEFENSE_ROWS = 5;
/** His own points list, and the sentence that counts it, stop here. Newest first. */
const OWN_POINTS_ROWS = 5;

export type DefenseResult = "over" | "under" | "push";

export interface DefenseRow {
  /** His page id. */
  playerId: string;
  name: string;
  team: string;
  date: string;
  line: number;
  result: DefenseResult;
  headshotKey: string | null;
}

export interface DefenseReading {
  /** Position group in words: "forwards". */
  group: string;
  /** Games that cleared the line. */
  hits: number;
  /** Decided games. A tie is not in this count. */
  total: number;
  opponent: string;
  rows: DefenseRow[];
}

function defenseResult(actual: number, line: number): DefenseResult {
  if (actual > line) return "over";
  if (actual < line) return "under";
  return "push";
}

/**
 * How players at his position did on their own points lines against tonight's
 * opponent. The list order is kept and capped. Nothing is returned when fewer
 * than three games were decided, and a tie is never counted as an under.
 */
export function defenseReading(comps: readonly SimilarPlayerComp[], group: string, opponent: string): DefenseReading | null {
  const taken = comps.slice(0, MAX_DEFENSE_ROWS);
  const rate = computeHitRate(
    taken.map((comp) => comp.actual - comp.line),
    0,
  );
  if (rate.total < MIN_DEFENSE_GAMES) return null;
  return {
    group,
    hits: rate.hits,
    total: rate.total,
    opponent,
    rows: taken.map((comp) => ({
      playerId: comp.playerId,
      name: comp.playerName,
      team: comp.teamAbbr,
      date: comp.date,
      line: comp.line,
      result: defenseResult(comp.actual, comp.line),
      headshotKey: comp.headshotKey,
    })),
  };
}

export interface OwnPointsGame {
  date: string;
  opponentAbbr: string;
  opponentLogoKey: string | null;
  isHome: boolean;
  pts: number;
}

export interface OwnPointsRow {
  opponent: string;
  logoKey: string | null;
  date: string;
  isHome: boolean;
  line: number;
  result: DefenseResult;
}

export interface OwnPointsReading {
  /** Last name, as the sentence names him. */
  name: string;
  /** Games in the latest sample that cleared tonight's points line. */
  hits: number;
  /** Decided games in that sample. A tie is not in this count. */
  total: number;
  rows: OwnPointsRow[];
}

/**
 * How he has done against tonight's points line. The sentence counts the same
 * games the list shows: his five newest. Nothing is returned when fewer than
 * three of them were decided.
 */
export function ownPointsReading(games: readonly OwnPointsGame[], line: number, name: string): OwnPointsReading | null {
  const recent = games.slice(-OWN_POINTS_ROWS);
  const rate = computeHitRate(
    recent.map((game) => game.pts),
    line,
  );
  if (rate.total < MIN_DEFENSE_GAMES) return null;
  return {
    name,
    hits: rate.hits,
    total: rate.total,
    rows: recent
      .slice()
      .reverse()
      .map((game) => ({
        opponent: game.opponentAbbr,
        logoKey: game.opponentLogoKey,
        date: game.date,
        isHome: game.isHome,
        line,
        result: defenseResult(game.pts, line),
      })),
  };
}

/** How comparable players fared against their own lines versus tonight's opponent. */
export function summarizeComps(comps: readonly SimilarPlayerComp[]): CompSummary {
  const rows = comps.map((comp) => {
    const diff = comp.actual - comp.line;
    return { ...comp, diff, diffPct: comp.line > 0 ? diff / comp.line : 0, hit: comp.actual > comp.line };
  });
  return {
    rows,
    averageDiff: average(rows.map((r) => r.diff)),
    averageDiffPct: average(rows.map((r) => r.diffPct)),
    hitRate: computeHitRate(
      rows.map((r) => r.diff),
      0,
    ),
  };
}
