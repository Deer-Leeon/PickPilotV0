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
 * lightened along its own hue until it reaches the ratio. A dark wine is
 * nudged toward red as it brightens, so it stays the team's red instead of
 * turning pink.
 */
export function liftForContrast(hex: string, surface: string, minRatio: number): string {
  const start = normalize(hex);
  if (contrastRatio(start, surface) >= minRatio) return start;
  const [rawHue, saturation, rawLight] = hsl(channels(start));
  let hue = rawHue;
  let light = rawLight;
  if (saturation >= 0.5 && hue >= 330) hue += (360 - hue) * 0.55;
  let color = start;
  for (let step = 0; step < 24; step += 1) {
    color = fromHsl(hue, saturation, light);
    if (contrastRatio(color, surface) >= minRatio) return color;
    light = Math.min(0.72, light + 0.035);
  }
  return color;
}

function linear(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** Hue in degrees, saturation and lightness from 0 to 1. */
function hsl([red, green, blue]: [number, number, number]): [number, number, number] {
  const [r, g, b] = [red, green, blue].map((channel) => channel / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const light = (max + min) / 2;
  const delta = max - min;
  if (delta === 0) return [0, 0, light];
  const saturation = delta / (1 - Math.abs(2 * light - 1));
  const hue = max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return [((hue * 60) % 360 + 360) % 360, saturation, light];
}

function fromHsl(hue: number, saturation: number, light: number): string {
  const chroma = (1 - Math.abs(2 * light - 1)) * saturation;
  const x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const match = light - chroma / 2;
  const sector = Math.floor(hue / 60) % 6;
  const [red, green, blue] = [
    [chroma, x, 0],
    [x, chroma, 0],
    [0, chroma, x],
    [0, x, chroma],
    [x, 0, chroma],
    [chroma, 0, x],
  ][sector] ?? [0, 0, 0];
  return channelsToHex([red + match, green + match, blue + match].map((channel) => Math.round(channel * 255)) as [number, number, number]);
}

function channelsToHex([red, green, blue]: [number, number, number]): string {
  return `#${[red, green, blue].map((channel) => channel.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

/**
 * Straight-line distance between two colours in RGB, from 0 (the same) to
 * about 441 (black to white). Unlike contrast, it tells a red from a green of
 * the same brightness.
 */
export function colorDistance(a: string, b: string): number {
  const [r1, g1, b1] = channels(a);
  const [r2, g2, b2] = channels(b);
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
}

/** The same colour at an opacity from 0 to 1, for a glow that keeps the team's hue. */
export function withAlpha(hex: string, alpha: number): string {
  const [red, green, blue] = channels(hex);
  return `rgb(${red} ${green} ${blue} / ${alpha})`;
}

function channels(hex: string): [number, number, number] {
  const value = normalize(hex).slice(1);
  return [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)];
}

function normalize(hex: string): string {
  return `#${hex.replace("#", "").slice(0, 6).toUpperCase()}`;
}
