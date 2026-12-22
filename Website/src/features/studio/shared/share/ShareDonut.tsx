import { ringArcs } from "@/lib/research/ring";

export interface DonutSlice {
  id: string;
  share: number;
  /** Stroke of this slice. Chart colors, because the theme cannot supply six hues. */
  color: string;
  /** Ink for the percent drawn on the slice. */
  ink: string;
}

/** Named slices, then the rest. Light slices take dark ink so the percent stays readable. */
const SHARE_COLORS: readonly { color: string; ink: string }[] = [
  { color: "#10b981", ink: "#f8fafc" },
  { color: "#3b82f6", ink: "#f8fafc" },
  { color: "#fbbf24", ink: "#1a1406" },
  { color: "#ec4899", ink: "#f8fafc" },
  { color: "#f97316", ink: "#1a1406" },
  { color: "#8b5cf6", ink: "#f8fafc" },
];
const REST_COLOR = { color: "#9ca3af", ink: "#111827" };

/** One slice per share row, in order: the named players take the six hues, the rest is grey. */
export function shareSlices(rows: readonly { id: string | null; share: number }[]): DonutSlice[] {
  return rows.map((row, index) => {
    const paint = row.id === null ? REST_COLOR : (SHARE_COLORS[index] ?? REST_COLOR);
    return { id: row.id ?? "rest", share: row.share, color: paint.color, ink: paint.ink };
  });
}

const RADIUS = 50;
const WIDTH = 12;
const GAP = 1.5;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const CENTER = 60;
const INNER = RADIUS - WIDTH / 2;
const OUTER = RADIUS + WIDTH / 2;
/** Percents are drawn inside the stroke, so the type stays smaller than the band. */
const FONT = 5.5;
/** A slice thinner than this leaves its percent to the table, so the marks do not collide. */
const LABELED = 8;

interface PlacedLabel {
  id: string;
  share: number;
  ink: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Degrees, clockwise, so the percent follows the band and stays readable. */
  rotate: number;
}

/** The percent follows the band. The lower half is flipped so it does not read upside down. */
function upright(mid: number): number {
  let deg = (mid * 180) / Math.PI + 90;
  deg = ((deg % 360) + 360) % 360;
  if (deg > 90 && deg < 270) deg += 180;
  return deg % 360;
}

/** The server and the browser can differ in a trig result's last digit, so drawn positions are rounded. */
function fixed(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/** True when the whole percent sits inside the stroke, not in the hole or past the rim. */
function fitsRing(x: number, y: number, w: number, h: number, mid: number): boolean {
  const rx = Math.cos(mid);
  const ry = Math.sin(mid);
  const tx = -ry;
  const ty = rx;
  for (const along of [-w / 2, w / 2]) {
    for (const across of [-h / 2, h / 2]) {
      const cx = x + tx * along + rx * across;
      const cy = y + ty * along + ry * across;
      const fromCenter = Math.hypot(cx - CENTER, cy - CENTER);
      if (fromCenter < INNER + 0.4 || fromCenter > OUTER - 0.4) return false;
    }
  }
  return true;
}

/** The percent's box once it has been turned to follow the band. */
function occupied(label: PlacedLabel): { x: number; y: number; w: number; h: number } {
  const rad = (label.rotate * Math.PI) / 180;
  const c = Math.abs(Math.cos(rad));
  const s = Math.abs(Math.sin(rad));
  return { x: label.x, y: label.y, w: label.w * c + label.h * s, h: label.w * s + label.h * c };
}

/** Wide slices, largest first. A percent that would leave the ring, or cover another, is left to the table. */
function placedLabels(slices: readonly { id: string; share: number; ink: string; length: number }[]): PlacedLabel[] {
  const candidates = slices.flatMap((slice, index) => {
    if (slice.share < LABELED) return [];
    const before = slices.slice(0, index).reduce((sum, item) => sum + item.share, 0);
    const mid = ((before + slice.share / 2) / 100) * Math.PI * 2 - Math.PI / 2;
    const text = `${slice.share}%`;
    const w = text.length * 3.5;
    const h = FONT + 1;
    const x = CENTER + Math.cos(mid) * RADIUS;
    const y = CENTER + Math.sin(mid) * RADIUS;
    const arc = (slice.share / 100) * Math.PI * 2 * INNER;
    if (w > arc || !fitsRing(x, y, w, h, mid)) return [];
    return [{ id: slice.id, share: slice.share, ink: slice.ink, x: fixed(x), y: fixed(y), w, h, rotate: fixed(upright(mid)) }];
  });
  const placed: PlacedLabel[] = [];
  for (const label of [...candidates].sort((a, b) => b.share - a.share)) {
    const box = occupied(label);
    const clear = placed.every((other) => {
      const taken = occupied(other);
      return Math.abs(box.x - taken.x) >= (box.w + taken.w) / 2 || Math.abs(box.y - taken.y) >= (box.h + taken.h) / 2;
    });
    if (clear) placed.push(label);
  }
  return placed;
}

/** The ring. Percents sit on the wide slices. The table beside it names every share. */
export function ShareDonut({ slices, label }: { slices: readonly DonutSlice[]; label: string }) {
  const arcs = ringArcs(
    slices.map((slice) => slice.share),
    CIRCUMFERENCE,
    GAP,
    100,
  );
  const drawn = slices.map((slice, index) => ({ ...slice, start: arcs[index]?.start ?? 0, length: arcs[index]?.length ?? 0 }));
  return (
    <svg viewBox="0 0 120 120" className="w-52 shrink-0 @md:w-[46%] @md:max-w-60 @md:min-w-48" role="img" aria-label={label}>
      <g transform={`rotate(-90 ${CENTER} ${CENTER})`}>
        {drawn.map((slice) => (
          <circle
            key={slice.id}
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill="none"
            stroke={slice.color}
            strokeWidth={WIDTH}
            strokeDasharray={`${fixed(slice.length)} ${fixed(CIRCUMFERENCE - slice.length)}`}
            strokeDashoffset={fixed(-slice.start)}
          />
        ))}
      </g>
      {placedLabels(drawn).map((label) => (
        <text
          key={label.id}
          x={label.x}
          y={label.y}
          transform={`rotate(${label.rotate} ${label.x} ${label.y})`}
          textAnchor="middle"
          dominantBaseline="central"
          fill={label.ink}
          fontSize={FONT}
          fontWeight="700"
          aria-hidden="true"
        >
          {label.share}%
        </text>
      ))}
    </svg>
  );
}
