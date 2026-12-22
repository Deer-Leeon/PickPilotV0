/** One arc of a ring chart, along its circumference. */
export interface RingArc {
  /** Where the arc starts, measured clockwise from the top. */
  start: number;
  /** Drawn length, the gap already taken off. */
  length: number;
}

/**
 * Arcs for shares of one ring, in order, clockwise from the top.
 * `whole` is the share that fills the circle: their sum unless given, or 100
 * for rounded percents that should keep their own lengths.
 * Each arc gives up `gap` so neighbours stay apart; a lone arc keeps the whole circle.
 */
export function ringArcs(
  shares: readonly number[],
  circumference: number,
  gap: number,
  whole: number = shares.reduce((sum, share) => sum + share, 0),
): RingArc[] {
  if (whole <= 0) return shares.map(() => ({ start: 0, length: 0 }));
  const cut = shares.length > 1 ? gap : 0;
  let start = 0;
  return shares.map((share) => {
    const span = (share / whole) * circumference;
    const arc = { start, length: Math.max(0, span - cut) };
    start += span;
    return arc;
  });
}
