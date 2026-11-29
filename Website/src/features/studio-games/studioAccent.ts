const FLOOR = 0.08;

/** The team's stored color, lifted only when it would disappear on the dark canvas. */
export function studioAccent(team: { abbr: string; color: string }): string {
  return lift(team.color);
}

function lift(hex: string): string {
  let color = normalize(hex);
  for (let step = 0; step < 16; step += 1) {
    if (relativeLuminance(color) >= FLOOR) return color;
    color = mixWhite(color, 0.16);
  }
  return color;
}

function relativeLuminance(hex: string): number {
  const [red, green, blue] = channels(hex).map(linear);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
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

/** A lighter ink of the same hue, for small type on the dark canvas. */
export function studioInk(hex: string): string {
  const { hue, saturation, lightness } = toHsl(normalize(hex));
  return fromHsl(hue, saturation, Math.min(0.78, lightness + 0.35));
}

function toHsl(hex: string): { hue: number; saturation: number; lightness: number } {
  const [red, green, blue] = channels(hex).map((channel) => channel / 255) as [number, number, number];
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  if (max === min) return { hue: 0, saturation: 0, lightness };
  const delta = max - min;
  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  const hue = (max === red ? (green - blue) / delta + (green < blue ? 6 : 0) : max === green ? (blue - red) / delta + 2 : (red - green) / delta + 4) / 6;
  return { hue, saturation, lightness };
}

function fromHsl(hue: number, saturation: number, lightness: number): string {
  const hueToRgb = (p: number, q: number, t: number) => {
    let turn = t;
    if (turn < 0) turn += 1;
    if (turn > 1) turn -= 1;
    if (turn < 1 / 6) return p + (q - p) * 6 * turn;
    if (turn < 1 / 2) return q;
    if (turn < 2 / 3) return p + (q - p) * (2 / 3 - turn) * 6;
    return p;
  };
  let red = lightness;
  let green = lightness;
  let blue = lightness;
  if (saturation !== 0) {
    const q = lightness < 0.5 ? lightness * (1 + saturation) : lightness + saturation - lightness * saturation;
    const p = 2 * lightness - q;
    red = hueToRgb(p, q, hue + 1 / 3);
    green = hueToRgb(p, q, hue);
    blue = hueToRgb(p, q, hue - 1 / 3);
  }
  const channel = (value: number) => Math.round(value * 255).toString(16).padStart(2, "0");
  return `#${channel(red)}${channel(green)}${channel(blue)}`.toUpperCase();
}
