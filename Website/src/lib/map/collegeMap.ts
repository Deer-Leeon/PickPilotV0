import type { Game } from "@/data/types";
import { cbbCampus, cbbCity, type CbbPlace } from "@/lib/cbbPlaces";
import { arcApex, flightLine } from "./flight";
import { projectCoords, stateShapes, type ArenaNode, type FlightArc } from "./projection";
import { isLightWash, paintState, type StatePaint } from "./stateMark";

export interface CollegeTrip {
  from: CbbPlace;
  to: CbbPlace;
  miles: number;
  shift: string;
}

function milesBetween(from: [number, number], to: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(to[1] - from[1]);
  const dLon = toRad(to[0] - from[0]);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(from[1])) * Math.cos(toRad(to[1])) * Math.sin(dLon / 2) ** 2;
  return Math.round(3958.8 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function offsetMinutes(timeZone: string, gameDate: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "shortOffset" }).formatToParts(gameDate);
  const raw = parts.find((part) => part.type === "timeZoneName")?.value ?? "GMT+0";
  const match = raw.match(/GMT([+-]\d+)(?::(\d+))?/);
  if (!match) return 0;
  const hours = Number.parseInt(match[1]!, 10);
  const mins = Number.parseInt(match[2] ?? "0", 10);
  return hours * 60 + (hours < 0 ? -mins : mins);
}

function shiftLabel(from: CbbPlace, to: CbbPlace, startsAt: string): string {
  const date = new Date(startsAt);
  const diffHours = (offsetMinutes(to.timeZone, date) - offsetMinutes(from.timeZone, date)) / 60;
  if (diffHours === 0) return "Same TZ";
  return `${diffHours > 0 ? "+" : ""}${diffHours}h TZ`;
}

/** Campus of a college club. Null when that club has no saved coordinates. */
export function collegeCampusPlace(teamId: string): CbbPlace | null {
  return cbbCampus(teamId);
}

/**
 * Where the game is played. A saved neutral site uses the venue city.
 * A home game uses the home campus. A neutral game with no saved venue stays blank.
 */
export function collegeGameSite(game: Game): CbbPlace | null {
  if (game.neutral === true) {
    return cbbCity(game.venue.city, game.venue.state);
  }
  return cbbCampus(game.home.team.id);
}

export function collegeTrip(game: Game): CollegeTrip | null {
  const from = collegeCampusPlace(game.away.team.id);
  const to = collegeGameSite(game);
  if (!from || !to) return null;
  if (!projectCoords(from.coords) || !projectCoords(to.coords)) return null;
  return { from, to, miles: milesBetween(from.coords, to.coords), shift: shiftLabel(from, to, game.startsAt) };
}

/** One curved flight per college game that has both ends, from the visitor to the game site. */
export function collegeFlightArcs(games: readonly Game[]): FlightArc[] {
  const arcs: FlightArc[] = [];
  for (const game of games) {
    const trip = collegeTrip(game);
    if (!trip) continue;
    const away = projectCoords(trip.from.coords);
    const home = projectCoords(trip.to.coords);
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

function campusNode(team: Game["away"]["team"], gameId: string, home: boolean): ArenaNode | null {
  const campus = cbbCampus(team.id);
  if (!campus) return null;
  const point = projectCoords(campus.coords);
  if (!point) return null;
  return { abbr: team.abbr, id: team.id, x: point.x, y: point.y, color: team.color, active: true, home, gameId };
}

/** Clubs playing tonight, plus a neutral venue when it is not a campus already drawn. */
export function collegeArenaNodes(games: readonly Game[]): ArenaNode[] {
  const nodes = new Map<string, ArenaNode>();
  for (const game of games) {
    const site = collegeGameSite(game);
    const homeCampus = cbbCampus(game.home.team.id);
    const siteIsHomeCampus = game.neutral !== true && homeCampus !== null;
    const away = campusNode(game.away.team, game.id, false);
    if (away) nodes.set(away.id, away);
    if (siteIsHomeCampus) {
      const home = campusNode(game.home.team, game.id, true);
      if (home) nodes.set(home.id, home);
    } else {
      const home = campusNode(game.home.team, game.id, false);
      if (home) nodes.set(home.id, home);
      if (site) {
        const point = projectCoords(site.coords);
        const alreadyDrawn = point !== null && [...nodes.values()].some((node) => node.x === point.x && node.y === point.y);
        if (point && !alreadyDrawn) {
          nodes.set(`venue:${game.id}`, {
            abbr: game.venue.city || game.home.team.abbr,
            id: `venue:${game.id}`,
            x: point.x,
            y: point.y,
            color: game.home.team.color,
            active: true,
            home: true,
            gameId: game.id,
          });
        }
      }
    }
  }
  return [...nodes.values()];
}

interface CollegeClub {
  abbr: string;
  state: string;
  color: string;
  wash: boolean;
  logoKey: string | null;
  x: number;
  y: number;
}

function collegeClub(team: Game["away"]["team"]): CollegeClub | null {
  const campus = cbbCampus(team.id);
  if (!campus) return null;
  if (!stateShapes.some((shape) => shape.code === campus.state)) return null;
  const point = projectCoords(campus.coords);
  if (!point) return null;
  return { abbr: team.id, state: campus.state, color: team.color, wash: isLightWash(team.color), logoKey: team.logoKey, x: point.x, y: point.y };
}

/** Only the chosen game paints its states, so a 50-game night stays readable. */
export function collegeStatePaints(games: readonly Game[], selectedId: string | null): StatePaint[] {
  if (!selectedId) return [];
  const game = games.find((entry) => entry.id === selectedId);
  if (!game) return [];
  const byState = new Map<string, CollegeClub[]>();
  for (const side of [game.away, game.home]) {
    const club = collegeClub(side.team);
    if (!club) continue;
    const clubs = byState.get(club.state) ?? [];
    clubs.push(club);
    byState.set(club.state, clubs);
  }
  const paints: StatePaint[] = [];
  for (const [code, clubs] of byState) {
    const shape = stateShapes.find((entry) => entry.code === code);
    if (shape) paints.push(paintState(shape, clubs));
  }
  return paints;
}

export function isCollegeNight(games: readonly Game[]): boolean {
  return games[0]?.leagueId === "cbb";
}
