import type { Game } from "@/data/types";
import { arcApex, flightLine, type FlightArrow } from "./flight";
import { collegeTrip } from "./collegeMap";
import { projectArena, projectCoords } from "./projection";

/** Width over height of the small drawing. */
export const MINI_FLIGHT_ASPECT = 7 / 4;

/** Room around the trip, in map units, so the ends and the bow are not cut. */
const PADDING = 22;

export interface MiniFlight {
  /** "x y width height" in map coordinates, cropped to the trip. */
  viewBox: string;
  path: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  arrow: FlightArrow;
}

/** One game's flight, cropped to the two arenas at a fixed aspect. Null without both arenas. */
export function miniFlight(game: Game): MiniFlight | null {
  let from: { x: number; y: number } | null;
  let to: { x: number; y: number } | null;
  if (game.leagueId === "cbb") {
    const trip = collegeTrip(game);
    if (!trip) return null;
    from = projectCoords(trip.from.coords);
    to = projectCoords(trip.to.coords);
  } else {
    from = projectArena(game.away.team.abbr);
    to = projectArena(game.home.team.abbr);
  }
  if (!from || !to) return null;
  const line = flightLine([from.x, from.y], [to.x, to.y]);
  const [, apexY] = arcApex([from.x, from.y], [to.x, to.y]);
  const left = Math.min(from.x, to.x) - PADDING;
  const right = Math.max(from.x, to.x) + PADDING;
  const top = Math.min(from.y, to.y, apexY) - PADDING;
  const bottom = Math.max(from.y, to.y) + PADDING;
  let width = right - left;
  let height = bottom - top;
  if (width / height < MINI_FLIGHT_ASPECT) width = height * MINI_FLIGHT_ASPECT;
  else height = width / MINI_FLIGHT_ASPECT;
  const x = (left + right) / 2 - width / 2;
  const y = (top + bottom) / 2 - height / 2;
  const round = (n: number) => Math.round(n * 10) / 10;
  return { viewBox: [x, y, width, height].map(round).join(" "), path: line.path, from, to, arrow: line.arrow };
}
