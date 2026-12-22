import { contrastRatio } from "@/lib/color";

/** The white the court lines are drawn in. */
const LINE = "#F8FAFC";

/** White lines need this contrast against the floor. */
const MIN_RATIO = 3;

/**
 * The home club's colour, darkened only where white lines would disappear on it.
 * A colour that already stands out is kept.
 */
export function homeFloor(color: string): string {
  let [red, green, blue] = channels(color);
  let hex = toHex(red, green, blue);
  for (let step = 0; step < 24; step += 1) {
    if (contrastRatio(hex, LINE) >= MIN_RATIO) return hex;
    red *= 0.88;
    green *= 0.88;
    blue *= 0.88;
    hex = toHex(red, green, blue);
  }
  return hex;
}

function channels(hex: string): [number, number, number] {
  const value = hex.replace("#", "").slice(0, 6);
  return [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)];
}

function toHex(red: number, green: number, blue: number): string {
  return `#${[red, green, blue].map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}
