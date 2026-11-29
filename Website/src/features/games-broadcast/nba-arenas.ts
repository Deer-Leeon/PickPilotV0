export type { NbaArena, NbaTeamAbbr } from "@/lib/arenas";
export { NBA_ARENAS, getFlightDistanceMiles, getTimezoneDeltaLabel } from "@/lib/arenas";

/**
 * How far the bow rises above the straight line. Long trips use a fraction of
 * the distance. A short hop is capped so the arrow still arrives along the
 * route instead of diving straight down.
 */
export function flightLift(dist: number, liftFactor = 0.22): number {
  // The bow must not rise so far that the arrow turns back on a short hop.
  const preferred = Math.max(dist * liftFactor, 26);
  return Math.min(preferred, dist * 0.18);
}

/** Builds an upward-bowed SVG quadratic Bézier path between projected [x, y] points */
export function buildFlightArcPath(
  start: [number, number],
  end: [number, number],
  liftFactor = 0.22
): string {
  const [x1, y1] = start;
  const [x2, y2] = end;
  const ctrlX = (x1 + x2) / 2;
  const ctrlY = (y1 + y2) / 2 - flightLift(Math.hypot(x2 - x1, y2 - y1), liftFactor);

  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

/** The top of the flight curve, halfway along the bow. */
export function arcApex(start: [number, number], end: [number, number], liftFactor = 0.22): [number, number] {
  const [x1, y1] = start;
  const [x2, y2] = end;
  const ctrlX = (x1 + x2) / 2;
  const ctrlY = (y1 + y2) / 2 - flightLift(Math.hypot(x2 - x1, y2 - y1), liftFactor);
  return [0.25 * x1 + 0.5 * ctrlX + 0.25 * x2, 0.25 * y1 + 0.5 * ctrlY + 0.25 * y2];
}

export interface FlightArrow {
  x: number;
  y: number;
  /** SVG degrees. 0 points east. Positive turns toward screen-down. */
  degrees: number;
}

function curvePoint(start: [number, number], control: [number, number], end: [number, number], t: number): [number, number] {
  const rest = 1 - t;
  return [
    rest * rest * start[0] + 2 * rest * t * control[0] + t * t * end[0],
    rest * rest * start[1] + 2 * rest * t * control[1] + t * t * end[1],
  ];
}

function curveTangent(start: [number, number], control: [number, number], end: [number, number], t: number): [number, number] {
  const rest = 1 - t;
  return [
    2 * rest * (control[0] - start[0]) + 2 * t * (end[0] - control[0]),
    2 * rest * (control[1] - start[1]) + 2 * t * (end[1] - control[1]),
  ];
}

/** Where the curve is `gap` map-units from the home city. */
function tipParameter(start: [number, number], control: [number, number], end: [number, number], gap: number): number {
  let low = 0;
  let high = 1;
  for (let step = 0; step < 18; step += 1) {
    const mid = (low + high) / 2;
    const point = curvePoint(start, control, end, mid);
    const distance = Math.hypot(end[0] - point[0], end[1] - point[1]);
    if (distance > gap) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

export interface FlightLine {
  /** Stroke ending at the arrow tip, so the head is the end of the line. */
  path: string;
  arrow: FlightArrow;
}

/** The drawn flight: the bow stops on the arrow, just outside the home ring. */
export function flightLine(start: [number, number], end: [number, number], liftFactor = 0.22): FlightLine {
  const distance = Math.hypot(end[0] - start[0], end[1] - start[1]);
  const lift = flightLift(distance, liftFactor);
  const control: [number, number] = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2 - lift];
  const gap = distance > 48 ? 16 : Math.max(7, distance * 0.34);
  const t = tipParameter(start, control, end, gap);
  const tip = curvePoint(start, control, end, t);
  const tangent = curveTangent(start, control, end, t);
  const handle: [number, number] = [(1 - t) * start[0] + t * control[0], (1 - t) * start[1] + t * control[1]];
  const x = Number(tip[0].toFixed(1));
  const y = Number(tip[1].toFixed(1));
  const place = (n: number) => n.toFixed(1);
  return {
    path: `M ${place(start[0])} ${place(start[1])} Q ${place(handle[0])} ${place(handle[1])} ${place(x)} ${place(y)}`,
    arrow: { x, y, degrees: (Math.atan2(tangent[1], tangent[0]) * 180) / Math.PI },
  };
}

/** A short arrowhead on the curve, aimed along it toward the home city. */
export function flightArrow(start: [number, number], end: [number, number], liftFactor = 0.22): FlightArrow {
  return flightLine(start, end, liftFactor).arrow;
}