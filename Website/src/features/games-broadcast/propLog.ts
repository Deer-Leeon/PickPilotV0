import type { Grade, OppRanks, StatId } from "@/data/types";
import { GRADE_ORDER, gradeRank } from "@/lib/research/grades";
import { STAT_FAMILIES, getStatValue, type BoxScoreStats } from "@/lib/research/stats";

export type PropLogWindow = "l5" | "l10" | "season";

export interface PropLogGame extends BoxScoreStats {
  id: string;
  date: string;
  opp?: string;
  isHome?: boolean;
}

export interface PropLogPart {
  key: keyof BoxScoreStats;
  value: number;
}

export interface PropLogBar {
  id: string;
  /** Day of the month, from the game date. */
  label: string;
  /** "@ BOS" or "vs MIA". The date when the opponent is missing. */
  matchup: string;
  total: number;
  parts: PropLogPart[];
  /** Strictly over the line. A push is a miss. */
  hit: boolean;
}

const WINDOW_COUNT: Record<PropLogWindow, number> = { l5: 5, l10: 10, season: Number.POSITIVE_INFINITY };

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

export interface SpreadNode {
  id: string;
  x: number;
  y: number;
  /** How far this node keeps from another, in the same units as x and y. */
  gap: number;
}

export interface SpreadBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

const PLOT_BOUNDS: SpreadBounds = { minX: 6, maxX: 94, minY: 6, maxY: 94 };

/** Pushes overlapping nodes apart. Pair order follows id, so the result does not drift. */
export function spreadPoints(nodes: readonly SpreadNode[], steps = 8, bounds: SpreadBounds = PLOT_BOUNDS): SpreadNode[] {
  const placed = nodes.map((node) => ({ ...node }));
  const order = [...placed].sort((a, b) => a.id.localeCompare(b.id));
  const clampX = (value: number) => Math.min(bounds.maxX, Math.max(bounds.minX, value));
  const clampY = (value: number) => Math.min(bounds.maxY, Math.max(bounds.minY, value));
  for (let step = 0; step < steps; step += 1) {
    for (let i = 0; i < order.length; i += 1) {
      for (let j = i + 1; j < order.length; j += 1) {
        const a = order[i];
        const b = order[j];
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const span = Math.hypot(dx, dy);
        const dist = span || 0.01;
        const limit = a.gap + b.gap;
        if (dist >= limit - 0.001) continue;
        const push = (limit - dist) / 2;
        const ux = span === 0 ? 1 : dx / span;
        const uy = span === 0 ? 0 : dy / span;
        a.x = clampX(a.x - ux * push);
        a.y = clampY(a.y - uy * push);
        b.x = clampX(b.x + ux * push);
        b.y = clampY(b.y + uy * push);
      }
    }
  }
  return placed;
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

export interface EdgeLabel {
  id: string;
  x: number;
  y: number;
  text: string;
  /** Right of the node, unless the node is near the right border. */
  side?: "left" | "right";
}

/** Keeps labels that fit beside their node. Earlier labels win. */
export function placeEdgeLabels(labels: readonly EdgeLabel[]): string[] {
  const width = 1000;
  const height = 640;
  const placed: { left: number; top: number; right: number; bottom: number }[] = [];
  const kept: string[] = [];
  for (const label of labels) {
    const boxWidth = label.text.length * 5.6 + 8;
    const anchor = (label.x / 100) * width;
    const left = label.side === "left" ? anchor - 18 - boxWidth : anchor + 18;
    const top = (label.y / 100) * height - 8;
    const box = { left, top, right: left + boxWidth, bottom: top + 16 };
    const hits = placed.some((other) => box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top);
    if (hits) continue;
    placed.push(box);
    kept.push(label.id);
  }
  return kept;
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

export interface PixelPoint {
  id: string;
  x: number;
  y: number;
}

export interface PixelBounds {
  width: number;
  height: number;
  pad: number;
}

function clampPixel(point: PixelPoint, bounds: PixelBounds) {
  point.x = Math.min(bounds.width - bounds.pad, Math.max(bounds.pad, point.x));
  point.y = Math.min(bounds.height - bounds.pad, Math.max(bounds.pad, point.y));
}

/** Pushes face centers apart until they are `minDist` apart. Pair order follows id. */
export function separateFaces(faces: readonly PixelPoint[], bounds: PixelBounds, minDist = 44, steps = 12): PixelPoint[] {
  const placed = faces.map((face) => ({ ...face }));
  const order = [...placed].sort((a, b) => a.id.localeCompare(b.id));
  for (let step = 0; step < steps; step += 1) {
    for (let i = 0; i < order.length; i += 1) {
      for (let j = i + 1; j < order.length; j += 1) {
        const a = order[i];
        const b = order[j];
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const span = Math.hypot(dx, dy);
        const dist = span || 0.01;
        if (dist >= minDist - 0.001) continue;
        const push = (minDist - dist) / 2;
        const ux = span === 0 ? 1 : dx / span;
        const uy = span === 0 ? 0 : dy / span;
        a.x -= ux * push;
        a.y -= uy * push;
        b.x += ux * push;
        b.y += uy * push;
        clampPixel(a, bounds);
        clampPixel(b, bounds);
      }
    }
  }
  return placed;
}

/** Moves a dot that sits inside `minDist` of a face straight away from the nearest face. */
export function clearDots(dots: readonly PixelPoint[], faces: readonly PixelPoint[], bounds: PixelBounds, minDist = 24, steps = 8): PixelPoint[] {
  const placed = dots.map((dot) => ({ ...dot }));
  const order = [...placed].sort((a, b) => a.id.localeCompare(b.id));
  for (let step = 0; step < steps; step += 1) {
    for (const dot of order) {
      let nearest: PixelPoint | null = null;
      let nearestDist = Number.POSITIVE_INFINITY;
      for (const face of faces) {
        const dist = Math.hypot(dot.x - face.x, dot.y - face.y);
        if (dist < nearestDist) {
          nearest = face;
          nearestDist = dist;
        }
      }
      if (!nearest || nearestDist >= minDist - 0.001) continue;
      const dx = dot.x - nearest.x;
      const dy = dot.y - nearest.y;
      const span = nearestDist || 0.01;
      const ux = nearestDist === 0 ? 1 : dx / span;
      const uy = nearestDist === 0 ? 0 : dy / span;
      dot.x = nearest.x + ux * minDist;
      dot.y = nearest.y + uy * minDist;
      clampPixel(dot, bounds);
    }
  }
  return placed;
}

export const EDGE_PILL = { width: 96, height: 20 };

const PILL_SLOTS = [
  { dx: 20, dy: 0 },
  { dx: -116, dy: 0 },
  { dx: 14, dy: -22 },
  { dx: -110, dy: 22 },
];

export interface PlacedPill {
  id: string;
  left: number;
  top: number;
}

function rectsOverlap(a: { left: number; top: number; right: number; bottom: number }, b: { left: number; top: number; right: number; bottom: number }) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/**
 * Top-left of the first pill slot that stays on the chart, clear of every face,
 * 16px clear of every dot, and clear of pills already placed. Score order wins.
 */
export function placeEdgePills(
  labels: readonly PixelPoint[],
  faces: readonly PixelPoint[],
  dots: readonly PixelPoint[],
  bounds: { width: number; height: number },
): PlacedPill[] {
  const pad = 12;
  const faceSize = 30;
  const kept: { left: number; top: number; right: number; bottom: number }[] = [];
  const placed: PlacedPill[] = [];
  for (const label of labels) {
    for (const slot of PILL_SLOTS) {
      const left = label.x + slot.dx;
      const top = label.y + slot.dy;
      const box = { left, top, right: left + EDGE_PILL.width, bottom: top + EDGE_PILL.height };
      if (box.left < pad || box.top < pad || box.right > bounds.width - pad || box.bottom > bounds.height - pad) continue;
      const hitsFace = faces.some((face) => rectsOverlap(box, {
        left: face.x - faceSize / 2,
        top: face.y - faceSize / 2,
        right: face.x + faceSize / 2,
        bottom: face.y + faceSize / 2,
      }));
      if (hitsFace) continue;
      const hitsDot = dots.some((dot) => dot.x >= box.left - 16 && dot.x <= box.right + 16 && dot.y >= box.top - 16 && dot.y <= box.bottom + 16);
      if (hitsDot) continue;
      if (kept.some((other) => rectsOverlap(box, other))) continue;
      kept.push(box);
      placed.push({ id: label.id, left, top });
      break;
    }
  }
  return placed;
}

export interface EdgeLayoutNode {
  id: string;
  x: number;
  y: number;
  face: boolean;
}

/** Face and dot positions in percent, plus pill boxes in pixels of `size`. */
export function layoutEdgeNodes(
  nodes: readonly EdgeLayoutNode[],
  size: { width: number; height: number },
  labelIds: readonly string[],
): { nodes: { id: string; x: number; y: number }[]; pills: PlacedPill[] } {
  const bounds = { width: size.width, height: size.height, pad: 12 };
  const pixels = nodes.map((node) => ({
    id: node.id,
    face: node.face,
    x: (node.x / 100) * size.width,
    y: (node.y / 100) * size.height,
  }));
  const faces = separateFaces(pixels.filter((node) => node.face).map(({ id, x, y }) => ({ id, x, y })), bounds);
  const faceById = new Map(faces.map((face) => [face.id, face]));
  const dots = clearDots(pixels.filter((node) => !node.face).map(({ id, x, y }) => ({ id, x, y })), faces, bounds, 26);
  const dotById = new Map(dots.map((dot) => [dot.id, dot]));
  const pills = placeEdgePills(
    labelIds.flatMap((id) => {
      const face = faceById.get(id);
      return face ? [{ id, x: face.x, y: face.y }] : [];
    }),
    faces,
    dots,
    size,
  );
  return {
    pills,
    nodes: pixels.map((node) => {
      const moved = node.face ? faceById.get(node.id) : dotById.get(node.id);
      return {
        id: node.id,
        x: ((moved?.x ?? node.x) / size.width) * 100,
        y: ((moved?.y ?? node.y) / size.height) * 100,
      };
    }),
  };
}

/** The best featured grade on the slate. Ties keep the order the slate already has. */
export function defaultBroadcastPlayer(players: readonly { id: string; grade: Grade | null }[]): string | null {
  let best: { id: string; rank: number } | null = null;
  for (const player of players) {
    if (!player.grade) continue;
    const rank = gradeRank(player.grade);
    if (rank < 0) continue;
    if (!best || rank < best.rank) best = { id: player.id, rank };
  }
  return best?.id ?? players[0]?.id ?? null;
}

/**
 * The opponent rank that already exists for this stat.
 * Assists and double-doubles have no matching rank, so they are left out.
 */
export function opponentPropRank(stat: StatId, ranks: OppRanks): { rank: number; label: string } | null {
  const match =
    stat === "PTS"
      ? { rank: ranks.defRtg, label: "DEF" }
      : stat === "3PM"
        ? { rank: ranks.zoneAtb3, label: "3PM" }
        : stat === "REB" || stat === "PR" || stat === "RA" || stat === "PRA"
          ? { rank: ranks.rebAllowed, label: "REB" }
          : null;
  if (!match || !Number.isFinite(match.rank)) return null;
  return match;
}

/** Recent games for the chart. The window is a slice of the log, newest games last. */
export function propLogBars(log: readonly PropLogGame[], stat: StatId, line: number, window: PropLogWindow): PropLogBar[] {
  const count = WINDOW_COUNT[window];
  const sample = Number.isFinite(count) ? log.slice(-count) : log;
  const components = STAT_FAMILIES[stat].components;
  return sample.map((game) => {
    const total = getStatValue(game, stat);
    const parts: PropLogPart[] =
      components.length > 1
        ? components.map((key) => ({ key, value: game[key] }))
        : [{ key: components[0] ?? "pts", value: total }];
    const day = Number(game.date.slice(8, 10));
    const label = Number.isFinite(day) ? String(day) : game.date;
    return {
      id: game.id,
      label,
      matchup: game.opp && typeof game.isHome === "boolean" ? `${game.isHome ? "vs" : "@"} ${game.opp}` : label,
      total,
      parts,
      hit: total > line,
    };
  });
}

/** Mean of the totals in the slice. Null when there are no games. */
export function sliceAverage(totals: readonly number[]): number | null {
  if (totals.length === 0) return null;
  return totals.reduce((sum, value) => sum + value, 0) / totals.length;
}

export interface PropLogAverages {
  seasonAvg: number | null;
  l10Avg: number | null;
  l5Avg: number | null;
  /** Lowest season total. Null when the log is empty. */
  min: number | null;
  /** Highest season total. Null when the log is empty. */
  max: number | null;
}

/**
 * Season, last-10 and last-5 means, plus the season range.
 * A short log still averages the games it has. The line is not part of the mean.
 */
export function summarizePropLog(log: readonly PropLogGame[], stat: StatId, line: number): PropLogAverages {
  void line;
  const totals = log.map((game) => getStatValue(game, stat));
  return {
    seasonAvg: sliceAverage(totals),
    l10Avg: sliceAverage(totals.slice(-10)),
    l5Avg: sliceAverage(totals.slice(-5)),
    min: totals.length === 0 ? null : Math.min(...totals),
    max: totals.length === 0 ? null : Math.max(...totals),
  };
}
