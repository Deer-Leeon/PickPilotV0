/**
 * How a zone is painted from the opponent's defensive rank. Rank 1 is the
 * toughest defense and 30 the softest. The four fills are the shot-zone
 * colours: red, orange, yellow, then green.
 */

export type ZoneStep = "red" | "orange" | "yellow" | "green";

export interface ZoneShade {
  step: ZoneStep;
  /** The zone's colour, used at full strength. */
  fill: string;
  stroke: string;
  /** Rank text drawn on the dark floor. */
  text: string;
}

/** Zones are painted in the colour itself, not a tint of it. */
export const ZONE_SHADE_ALPHA = 1;

const SHADES: Record<ZoneStep, ZoneShade> = {
  red: { step: "red", fill: "#EE4445", stroke: "#EE4445", text: "#EE4445" },
  orange: { step: "orange", fill: "#ED8936", stroke: "#ED8936", text: "#ED8936" },
  yellow: { step: "yellow", fill: "#F3C420", stroke: "#F3C420", text: "#F3C420" },
  green: { step: "green", fill: "#B0BB59", stroke: "#B0BB59", text: "#B0BB59" },
};

/** The paint for one defensive rank. Ranks outside 1–30 still land on an end step. */
export function zoneShade(rank: number): ZoneShade {
  if (rank <= 11) return SHADES.red;
  if (rank <= 15) return SHADES.orange;
  if (rank <= 19) return SHADES.yellow;
  return SHADES.green;
}
