import { geoAlbersUsa, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import atlas from "us-atlas/states-10m.json";
import type { Game } from "@/data/types";
import { NBA_ARENAS, type NbaTeamAbbr } from "@/lib/arenas";
import { arcApex, flightLine, type FlightArrow } from "./flight";

/**
 * The command-center map. State outlines and arena dots share one Albers
 * projection. Toronto falls outside that projection, so it is drawn at Buffalo.
 */

export const MAP_VIEW = { width: 960, height: 600 } as const;

/** Buffalo, used when geoAlbersUsa cannot place Toronto. */
export const BUFFALO: [number, number] = [-78.8784, 42.8864];

const topology = atlas as unknown as Topology<{ states: GeometryCollection }>;
const states = feature(topology, topology.objects.states);
const projection = geoAlbersUsa().fitExtent(
  [
    [28, 16],
    [MAP_VIEW.width - 28, MAP_VIEW.height - 20],
  ],
  states as GeoPermissibleObjects,
);

/** The floating card covers about this much of the bottom of the map. */
const SOUTH_CLEARANCE = 130;

function projectedY(coords: [number, number]): number {
  return projection(coords)?.[1] ?? 0;
}

const [originX, originY] = projection.translate() as [number, number];
projection.translate([originX, originY - 50]);

const southernmost = Math.max(
  projectedY(NBA_ARENAS.MIA.coords),
  projectedY(NBA_ARENAS.ORL.coords),
  projectedY(NBA_ARENAS.NOP.coords),
  projectedY(NBA_ARENAS.HOU.coords),
  projectedY(NBA_ARENAS.SAS.coords),
  projectedY(NBA_ARENAS.DAL.coords),
);
if (southernmost > MAP_VIEW.height - SOUTH_CLEARANCE) {
  const centerY = (projection.translate() as [number, number])[1];
  const spare = MAP_VIEW.height - SOUTH_CLEARANCE - centerY;
  const reach = southernmost - centerY;
  if (reach > 0 && spare > 0) projection.scale(projection.scale() * (spare / reach));
}

const draw = geoPath(projection);

export const stateOutlines: readonly string[] = ("features" in states ? states.features : [states])
  .map((shape) => draw(shape as GeoPermissibleObjects))
  .filter((outline): outline is string => outline !== null);

export function arenaCode(abbr: string): NbaTeamAbbr | null {
  return abbr in NBA_ARENAS ? (abbr as NbaTeamAbbr) : null;
}

/** Toronto uses Buffalo when a US projection drops it. */
export function placedArena(
  abbr: NbaTeamAbbr,
  project: (coords: [number, number]) => [number, number] | null,
): [number, number] | null {
  const direct = project(NBA_ARENAS[abbr].coords);
  if (direct) return direct;
  return abbr === "TOR" ? project(BUFFALO) : null;
}

/** Project an arena onto the command-center map. */
export function projectArena(abbr: string): { x: number; y: number } | null {
  const code = arenaCode(abbr);
  if (!code) return null;
  const placed = placedArena(code, (coords) => {
    const point = projection(coords);
    return point ? [point[0], point[1]] : null;
  });
  if (!placed) return null;
  return { x: Math.round(placed[0] * 10) / 10, y: Math.round(placed[1] * 10) / 10 };
}

export interface FlightArc {
  gameId: string;
  awayAbbr: string;
  homeAbbr: string;
  path: string;
  /** Top of the curve, in map coordinates. */
  apex: { x: number; y: number };
  /** Short head just before the home floor, aimed along the arrival. */
  arrow: FlightArrow;
}

export interface ArenaNode {
  abbr: string;
  x: number;
  y: number;
  /** Team colour, used only for the home-court ring. */
  color: string;
  active: boolean;
  home: boolean;
  gameId: string | null;
}

/** One curved flight per game that has both arenas, from the visitor to the home floor. */
export function flightArcs(games: readonly Game[]): FlightArc[] {
  const arcs: FlightArc[] = [];
  for (const game of games) {
    const away = projectArena(game.away.team.abbr);
    const home = projectArena(game.home.team.abbr);
    if (!away || !home) continue;
    const [x, y] = arcApex([away.x, away.y], [home.x, home.y]);
    const line = flightLine([away.x, away.y], [home.x, home.y]);
    arcs.push({
      gameId: game.id,
      awayAbbr: game.away.team.abbr,
      homeAbbr: game.home.team.abbr,
      path: line.path,
      apex: { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 },
      arrow: line.arrow,
    });
  }
  return arcs;
}

/** Every arena. Teams on `games` are active; the home side is marked. */
export function arenaNodes(games: readonly Game[]): ArenaNode[] {
  const playing = new Map<string, { home: boolean; gameId: string }>();
  for (const game of games) {
    playing.set(game.away.team.abbr, { home: false, gameId: game.id });
    playing.set(game.home.team.abbr, { home: true, gameId: game.id });
  }
  const nodes: ArenaNode[] = [];
  for (const arena of Object.values(NBA_ARENAS)) {
    const point = projectArena(arena.abbr);
    if (!point) continue;
    const role = playing.get(arena.abbr);
    nodes.push({
      abbr: arena.abbr,
      x: point.x,
      y: point.y,
      color: arena.primaryColor,
      active: Boolean(role),
      home: role?.home ?? false,
      gameId: role?.gameId ?? null,
    });
  }
  return nodes;
}

/** Screen offset for a team abbreviation so clustered cities do not sit on a flight. */
export function labelNudge(abbr: string): { dx: number; dy: number; anchor: "start" | "middle" | "end" } {
  const nudges: Record<string, { dx: number; dy: number; anchor: "start" | "middle" | "end" }> = {
    BOS: { dx: 14, dy: -18, anchor: "start" },
    NYK: { dx: -14, dy: -2, anchor: "end" },
    PHI: { dx: -14, dy: 16, anchor: "end" },
    BKN: { dx: 14, dy: 2, anchor: "start" },
    WAS: { dx: 0, dy: 18, anchor: "middle" },
    SAC: { dx: 12, dy: -18, anchor: "start" },
    GSW: { dx: -14, dy: 0, anchor: "end" },
    LAL: { dx: -14, dy: -16, anchor: "end" },
    LAC: { dx: -14, dy: 16, anchor: "end" },
  };
  return nudges[abbr] ?? { dx: 0, dy: -14, anchor: "middle" };
}

/** Miles with a thousands separator. Deterministic, unlike toLocaleString. */
export function formatMiles(miles: number): string {
  return String(Math.round(miles)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
