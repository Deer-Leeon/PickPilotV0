import type { Grade } from "@/data/types";
import { GRADE_ORDER, gradeRank } from "@/lib/research/grades";

/** Worst to best. A+ is not a grade in the data, so it is not a tick. */
export const EDGE_GRADES: readonly Grade[] = ["F", "D", "D+", "C", "B", "B+", "A-", "A"];

export interface EdgePoint {
  /** 0 to 100 across the plot. */
  x: number;
  /** 0 to 100 down the plot. 95% sits at the top. */
  y: number;
  rate: number;
}

/**
 * Where a prop sits on the edge plot. The rate is the real season rate.
 * A rate outside 50–95% is drawn on the nearest edge. The nudge only separates twins.
 */
export function edgePlotPosition(playerId: string, grade: Grade, hits: number, total: number): EdgePoint | null {
  const index = EDGE_GRADES.indexOf(grade);
  if (index < 0 || total <= 0 || !Number.isFinite(hits)) return null;
  const rate = hits / total;
  const x = 8 + (index / (EDGE_GRADES.length - 1)) * 84 + nudge(playerId) * 2.2;
  const clamped = Math.min(0.95, Math.max(0.5, rate));
  const y = 8 + ((0.95 - clamped) / 0.45) * 84 + nudge(`${playerId}:y`) * 2.2;
  return { x: Math.min(94, Math.max(6, x)), y: Math.min(94, Math.max(6, y)), rate };
}

/**
 * 0 to 1. A is 1 and F is 0. The hit rate is the season record.
 * The log's distance from the line is included only when the log has games.
 */
export function edgeScore(grade: Grade, hits: number, total: number, average: number | null, line: number): number | null {
  const rank = gradeRank(grade);
  if (rank < 0 || total <= 0 || !Number.isFinite(hits)) return null;
  const parts = [1 - rank / (GRADE_ORDER.length - 1), hits / total];
  if (average !== null && Number.isFinite(line) && line !== 0) {
    const gap = Math.max(-1, Math.min(1, (average - line) / Math.abs(line)));
    parts.push((gap + 1) / 2);
  }
  return parts.reduce((sum, value) => sum + value, 0) / parts.length;
}

/** Season mean minus the line. An empty log stays out of the plot. */
export function edgeGap(average: number | null, line: number): number | null {
  if (average === null || !Number.isFinite(average) || !Number.isFinite(line)) return null;
  return average - line;
}

/** A window that always contains zero, with a little air around the real gaps. */
export function edgeGapDomain(gaps: readonly number[]): { min: number; max: number } {
  let min = 0;
  let max = 0;
  for (const gap of gaps) {
    if (gap < min) min = gap;
    if (gap > max) max = gap;
  }
  if (min === max) return { min: min - 1, max: max + 1 };
  const pad = (max - min) * 0.08;
  return { min: min - pad, max: max + pad };
}

/** 45% sits at the bottom and 90% at the top. A rate outside that range uses the nearer edge. */
export function edgeHitY(rate: number): number {
  const clamped = Math.min(0.9, Math.max(0.45, rate));
  return 8 + ((0.9 - clamped) / 0.45) * 84;
}

/** Across the plot. Zero is wherever it falls inside a domain that contains it. */
export function edgeGapX(gap: number, domain: { min: number; max: number }): number {
  const span = domain.max - domain.min || 1;
  return 8 + ((gap - domain.min) / span) * 84;
}

/** "+4.5", "-3.0", "0.0". */
export function formatEdgeGap(gap: number): string {
  const tenths = gap.toFixed(1);
  return gap > 0 ? `+${tenths}` : tenths;
}

export type EdgeSortKey = "player" | "line" | "grade" | "rate";

export interface EdgeSortRow {
  name: string;
  line: number;
  grade: Grade;
  rate: number;
}

const DESK_DOWN: Record<EdgeSortKey, boolean> = { player: false, line: false, grade: true, rate: true };

/**
 * Negative when `a` comes first. `down` matches the header arrow.
 * Desk order is A–Z, a low line, the best grade, and the highest hit rate.
 * Ties break to the better grade, then the name.
 */
export function compareEdgeRows(a: EdgeSortRow, b: EdgeSortRow, key: EdgeSortKey, down: boolean): number {
  const primary = key === "player"
    ? a.name.localeCompare(b.name)
    : key === "line"
      ? a.line - b.line
      : key === "grade"
        ? gradeRank(a.grade) - gradeRank(b.grade)
        : b.rate - a.rate;
  const directed = down === DESK_DOWN[key] ? primary : -primary;
  if (directed !== 0) return directed;
  if (key !== "grade") {
    const grade = gradeRank(a.grade) - gradeRank(b.grade);
    if (grade !== 0) return grade;
  }
  if (key !== "player") return a.name.localeCompare(b.name);
  return 0;
}

function nudge(value: string): number {
  let n = 0;
  for (let i = 0; i < value.length; i += 1) n = (n * 33 + value.charCodeAt(i)) % 1000;
  return n / 999 * 2 - 1;
}

/** ±1.8% across and ±1.5% down. The same id always lands in the same place. */
export function edgeJitter(id: string): { x: number; y: number } {
  return { x: nudge(id) * 1.8, y: nudge(`${id}:y`) * 1.5 };
}
