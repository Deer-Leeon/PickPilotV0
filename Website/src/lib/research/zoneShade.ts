/**
 * How a zone is painted from the opponent's defensive rank. Rank 1 is the
 * toughest defense and 30 the softest. The steps match the tough and soft
 * bands in matchup.ts, with the ranks between them split into amber and yellow
 * so a middle defense is not drawn as red.
 */

export type ZoneStep = "orange" | "amber" | "yellow" | "green";

export interface ZoneShade {
  step: ZoneStep;
  /** Zone fill. The same strength on every zone, so the hue is the signal. */
  fill: string;
  stroke: string;
  /** Rank text drawn on the dark floor. */
  text: string;
}

/** One strength for every zone, so a busier zone is not a stronger color. */
export const ZONE_SHADE_ALPHA = 0.42;

const SHADES: Record<ZoneStep, ZoneShade> = {
  orange: { step: "orange", fill: "#f97316", stroke: "#fdba74", text: "#fdba74" },
  amber: { step: "amber", fill: "#f59e0b", stroke: "#fbbf24", text: "#fbbf24" },
  yellow: { step: "yellow", fill: "#facc15", stroke: "#fde047", text: "#fde047" },
  green: { step: "green", fill: "#34d399", stroke: "#6ee7b7", text: "#6ee7b7" },
};

/** The paint for one defensive rank. Ranks outside 1–30 still land on an end step. */
export function zoneShade(rank: number): ZoneShade {
  if (rank <= 11) return SHADES.orange;
  if (rank <= 15) return SHADES.amber;
  if (rank <= 19) return SHADES.yellow;
  return SHADES.green;
}
