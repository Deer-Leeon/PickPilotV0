import { NBA_ARENAS } from "@/lib/arenas";
import { arenaCode, projectArena, stateShapes, type StateShape } from "./projection";

/** A near-white primary, such as the Nets, stays a wash so the state does not turn white. */
const LIGHT_WASH = 0.85;

/** How strongly a club color covers its state. A light primary uses the wash. */
export const STATE_FILL = 0.7;
export const STATE_WASH = 0.22;

/** A state smaller than this, on its shorter side, still gets a readable mark. */
export const STATE_MARK_MIN = 42;

/** The crest stops growing here. The state border trims whatever still hangs over. */
export const STATE_MARK_MAX = 168;

export interface DepartureMark {
  code: string;
  color: string;
  /** True when the primary is near white. */
  wash: boolean;
  logoKey: string | null;
}

interface Visitor {
  away: { team: { abbr: string; logoKey: string | null } };
}

/** Relative luminance of a #RRGGBB color, or null when the string is not one. */
function luminance(color: string): number | null {
  const match = /^#([\da-f]{6})$/i.exec(color);
  if (!match?.[1]) return null;
  const hex = match[1];
  const channel = (pair: string) => {
    const value = Number.parseInt(pair, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const red = channel(hex.slice(0, 2));
  const green = channel(hex.slice(2, 4));
  const blue = channel(hex.slice(4, 6));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** Near-white primaries wash the land. Every other club color fills it. */
export function isLightWash(color: string): boolean {
  const light = luminance(color);
  return light !== null && light >= LIGHT_WASH;
}

/** The resting flight's ink. A near-white primary would disappear, so it uses the muted ink. */
export function flightThread(abbr: string): string {
  const code = arenaCode(abbr);
  if (!code) return "var(--color-fg-muted)";
  const color = NBA_ARENAS[code].primaryColor;
  return isLightWash(color) ? "var(--color-fg-muted)" : color;
}

export function stateFillOpacity(color: string): number {
  return isLightWash(color) ? STATE_WASH : STATE_FILL;
}

/**
 * The state the visitor flies out of. Toronto has no shape on this map.
 * A club with no arena has none either.
 */
export function departureMark(game: Visitor): DepartureMark | null {
  const code = arenaCode(game.away.team.abbr);
  if (!code) return null;
  const state = NBA_ARENAS[code].state;
  if (!stateShapes.some((shape) => shape.code === state)) return null;
  const color = NBA_ARENAS[code].primaryColor;
  return { code: state, color, wash: isLightWash(color), logoKey: game.away.team.logoKey };
}

export interface StateBand {
  abbr: string;
  color: string;
  wash: boolean;
  logoKey: string | null;
  logo: { x: number; y: number; size: number };
  /** A strip of the state, in map space. Absent when the club has the whole state. */
  clip: string | null;
}

export interface StateDivider {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface StatePaint {
  code: string;
  bands: StateBand[];
  /** One slanted cut between each pair of clubs. */
  dividers: StateDivider[];
}

interface Side {
  team: { abbr: string; logoKey: string | null };
}

interface Club {
  abbr: string;
  state: string;
  color: string;
  wash: boolean;
  logoKey: string | null;
  x: number;
  y: number;
}

/** How far a clip reaches past the state, so the cut stays a straight line. */
const STRIP_REACH = 8000;

function clubOf(team: Side["team"]): Club | null {
  const code = arenaCode(team.abbr);
  if (!code) return null;
  const arena = NBA_ARENAS[code];
  if (!stateShapes.some((shape) => shape.code === arena.state)) return null;
  const point = projectArena(team.abbr);
  if (!point) return null;
  return { abbr: team.abbr, state: arena.state, color: arena.primaryColor, wash: isLightWash(arena.primaryColor), logoKey: team.logoKey, x: point.x, y: point.y };
}

function spreadAxis(clubs: readonly Club[]): { x: number; y: number } {
  let far = clubs[0]!;
  let near = clubs[0]!;
  let best = -1;
  for (const a of clubs) {
    for (const b of clubs) {
      const distance = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
      if (distance > best) {
        best = distance;
        near = a;
        far = b;
      }
    }
  }
  const dx = far.x - near.x;
  const dy = far.y - near.y;
  const length = Math.hypot(dx, dy);
  if (length < 1) return { x: 0.6, y: 0.8 };
  return { x: dx / length, y: dy / length };
}

function along(club: Club, origin: { x: number; y: number }, axis: { x: number; y: number }): number {
  return (club.x - origin.x) * axis.x + (club.y - origin.y) * axis.y;
}

function strip(origin: { x: number; y: number }, axis: { x: number; y: number }, from: number, to: number): string {
  const tangent = { x: -axis.y, y: axis.x };
  const end = (distance: number, across: number) => {
    const x = origin.x + axis.x * distance + tangent.x * across;
    const y = origin.y + axis.y * distance + tangent.y * across;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  };
  return [end(from, STRIP_REACH), end(from, -STRIP_REACH), end(to, -STRIP_REACH), end(to, STRIP_REACH)].join(" ");
}

function crestSize(shorter: number): number {
  return Math.min(STATE_MARK_MAX, Math.max(STATE_MARK_MIN, shorter * 0.92));
}

/** The face of the mark sits between the middle of the state and the arena, so a border trims the rim. */
function markAt(shape: StateShape, arena: { x: number; y: number }, size: number): { x: number; y: number; size: number } {
  const cx = (shape.x + shape.width / 2) * 0.65 + arena.x * 0.35;
  const cy = (shape.y + shape.height / 2) * 0.65 + arena.y * 0.35;
  return { x: cx - size / 2, y: cy - size / 2, size };
}

/** The middle of one club's half, on the state center's cross-axis. */
function halfMiddle(shape: StateShape, origin: { x: number; y: number }, axis: { x: number; y: number }, cut: number, sign: -1 | 1): { x: number; y: number } {
  const alongOf = (x: number, y: number) => (x - origin.x) * axis.x + (y - origin.y) * axis.y;
  const corners = [shape.y, shape.y + shape.height].flatMap((y) => [shape.x, shape.x + shape.width].map((x) => alongOf(x, y)));
  const edge = sign < 0 ? Math.min(...corners) : Math.max(...corners);
  const midX = shape.x + shape.width / 2;
  const midY = shape.y + shape.height / 2;
  const shift = (edge + cut) / 2 - alongOf(midX, midY);
  return { x: midX + axis.x * shift, y: midY + axis.y * shift };
}

function logoAt(club: Club, origin: { x: number; y: number }, axis: { x: number; y: number }, cut: number, sign: -1 | 1, size: number, shape: StateShape): { x: number; y: number; size: number } {
  const home = halfMiddle(shape, origin, axis, cut, sign);
  const cx = home.x * 0.55 + club.x * 0.45;
  const cy = home.y * 0.55 + club.y * 0.45;
  return { x: cx - size / 2, y: cy - size / 2, size };
}

export function paintState(shape: StateShape, clubs: readonly Club[]): StatePaint {
  if (clubs.length === 1) {
    const club = clubs[0]!;
    return {
      code: shape.code,
      bands: [{ abbr: club.abbr, color: club.color, wash: club.wash, logoKey: club.logoKey, logo: markAt(shape, club, crestSize(Math.min(shape.width, shape.height))), clip: null }],
      dividers: [],
    };
  }
  const axis = spreadAxis(clubs);
  const sorted = [...clubs].sort((a, b) => a.x * axis.x + a.y * axis.y - (b.x * axis.x + b.y * axis.y));
  const origin = { x: sorted[0]!.x, y: sorted[0]!.y };
  const cuts = sorted.slice(1).map((club, index) => (along(sorted[index]!, origin, axis) + along(club, origin, axis)) / 2);
  const bands: StateBand[] = [];
  const dividers: StateDivider[] = [];
  const tangent = { x: -axis.y, y: axis.x };
  const reach = Math.hypot(shape.width, shape.height);
  for (let index = 0; index < sorted.length; index += 1) {
    const club = sorted[index]!;
    const from = index === 0 ? cuts[0]! - STRIP_REACH : cuts[index - 1]!;
    const to = index === sorted.length - 1 ? cuts[index - 1]! + STRIP_REACH : cuts[index]!;
    const cut = index === 0 ? to : from;
    const size = crestSize(Math.min(shape.width, shape.height));
    const deeper: -1 | 1 = along(club, origin, axis) <= cut ? -1 : 1;
    bands.push({
      abbr: club.abbr,
      color: club.color,
      wash: club.wash,
      logoKey: club.logoKey,
      logo: logoAt(club, origin, axis, cut, deeper, size, shape),
      clip: strip(origin, axis, from, to),
    });
    if (index === sorted.length - 1) continue;
    const next = sorted[index + 1]!;
    const mid = { x: (club.x + next.x) / 2, y: (club.y + next.y) / 2 };
    dividers.push({
      x1: mid.x - tangent.x * reach,
      y1: mid.y - tangent.y * reach,
      x2: mid.x + tangent.x * reach,
      y2: mid.y + tangent.y * reach,
    });
  }
  return { code: shape.code, bands, dividers };
}

/** Every club that plays tonight. Two clubs in one state split it along the line between them. */
export function statePaints(games: readonly { away: Side; home: Side }[]): StatePaint[] {
  const byState = new Map<string, Club[]>();
  const seen = new Set<string>();
  for (const game of games) {
    for (const side of [game.away, game.home]) {
      const club = clubOf(side.team);
      if (!club || seen.has(club.abbr)) continue;
      seen.add(club.abbr);
      const clubs = byState.get(club.state) ?? [];
      clubs.push(club);
      byState.set(club.state, clubs);
    }
  }
  const paints: StatePaint[] = [];
  for (const [code, clubs] of byState) {
    const shape = stateShapes.find((entry) => entry.code === code);
    if (shape) paints.push(paintState(shape, clubs));
  }
  return paints;
}

/** The logo's square. It fills much of a small state, and a large state stops at the ceiling. */
export function stateMarkBox(shape: Pick<StateShape, "x" | "y" | "width" | "height">): { x: number; y: number; size: number } {
  const shorter = Math.min(shape.width, shape.height);
  const size = crestSize(shorter);
  return { x: shape.x + shape.width / 2 - size / 2, y: shape.y + shape.height / 2 - size / 2, size };
}
