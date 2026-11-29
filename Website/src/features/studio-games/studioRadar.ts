import type { RadarAxis } from "@/data/types";
import { RADAR_AXES } from "@/lib/research/matchup";

/** Rank 1 sits on the outer ring. Rank 30 sits at 5 percent of that radius. */
export function rankRadius(rank: number): number | null {
  if (!Number.isFinite(rank)) return null;
  return 1 - ((rank - 1) / 29) * 0.95;
}

/** One radius per radar axis. A missing rank leaves the polygon out. */
export function radarRadii(ranks: Record<RadarAxis, number>): number[] | null {
  const radii = RADAR_AXES.map((axis) => rankRadius(ranks[axis.id]));
  return radii.every((radius): radius is number => radius !== null) ? radii : null;
}
