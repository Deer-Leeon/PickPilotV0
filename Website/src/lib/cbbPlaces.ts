import places from "./cbbPlaces.json";

/**
 * College campuses and venue cities. Coordinates are Census place points, or a
 * Census geocoder match when the gazetteer had no place of that name. The
 * website never geocodes while someone is browsing.
 */

export interface CbbPlace {
  coords: [number, number];
  timeZone: string;
}

export interface CbbCampus extends CbbPlace {
  city: string;
  state: string;
}

const CAMPUSES = places.campuses as unknown as Record<string, CbbCampus>;
const CITIES = places.cities as unknown as Record<string, CbbPlace>;

/** ESPN team id, with or without the Studio `cbb-` prefix. */
export function cbbCampusId(teamId: string): string {
  return teamId.startsWith("cbb-") ? teamId.slice(4) : teamId;
}

export function cbbCampus(teamId: string): CbbCampus | null {
  return CAMPUSES[cbbCampusId(teamId)] ?? null;
}

export function cbbCityKey(city: string, state: string): string {
  return `${city}|${state}`;
}

export function cbbCity(city: string, state: string | undefined): CbbPlace | null {
  if (!city || !state) return null;
  return CITIES[cbbCityKey(city, state)] ?? null;
}
