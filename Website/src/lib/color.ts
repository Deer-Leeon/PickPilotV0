/** Colour maths on `#rrggbb` strings. WCAG 2 definitions of luminance and contrast. */

export function relativeLuminance(hex: string): number {
  const [red, green, blue] = channels(hex).map(linear);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** From 1 (no contrast) to 21 (black on white). Order of the two colours does not matter. */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/**
 * The colour itself when it already stands out from the surface, otherwise
 * mixed toward white until it reaches the ratio. Hue is kept.
 */
export function liftForContrast(hex: string, surface: string, minRatio: number): string {
  let color = normalize(hex);
  for (let step = 0; step < 16; step += 1) {
    if (contrastRatio(color, surface) >= minRatio) return color;
    color = mixWhite(color, 0.16);
  }
  return color;
}

function linear(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function mixWhite(hex: string, amount: number): string {
  const mixed = channels(hex).map((channel) => Math.round(channel + (255 - channel) * amount));
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

function channels(hex: string): [number, number, number] {
  const value = normalize(hex).slice(1);
  return [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)];
}

function normalize(hex: string): string {
  return `#${hex.replace("#", "").slice(0, 6).toUpperCase()}`;
}
