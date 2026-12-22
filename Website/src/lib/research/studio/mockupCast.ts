/** One played game for one club. A game he missed is not in this list. */
export interface CastLine {
  id: string;
  name: string;
  team: string;
  position: string;
  /** "2026-10-22". The latest night supplies his name and position. */
  date: string;
  pts: number;
  reb: number;
  ast: number;
  /** Null when this game did not record a three. A made zero is 0. */
  fg3m: number | null;
  /** Field-goal attempts. Null when this game did not record them. */
  fga: number | null;
}

export type CourtSpot = "G" | "F" | "C";

export interface MockupMate {
  id: string;
  name: string;
  spot: CourtSpot | null;
  pts: number;
  reb: number;
  ast: number;
  /** Null when none of his games for this club recorded a three. */
  fg3m: number | null;
  /** Null when none of his games for this club recorded his attempts. */
  fga: number | null;
}

/** One club's season totals, led by the player the gallery can select. */
export interface MockupClub {
  id: string;
  name: string;
  teamAbbr: string;
  mates: MockupMate[];
}

/** The club the page draws, with the name and the face the data layer adds. */
export interface MockupCastPlayer extends MockupClub {
  teamName: string;
  headshotKey: string | null;
}

/** How many clubs the gallery offers. */
export const MOCKUP_CAST_SIZE = 5;

/** G, F, or C from a listed position. "SG" is a guard. An empty spot is null. */
export function courtSpot(position: string): CourtSpot | null {
  const token = position.trim().toUpperCase().split("-")[0] ?? "";
  if (token === "C" || token === "CENTER") return "C";
  if (token === "F" || token === "SF" || token === "PF" || token === "FORWARD") return "F";
  if (token === "G" || token === "PG" || token === "SG" || token === "GUARD") return "G";
  return null;
}

/**
 * Five players, each the leading scorer of a different club, and every
 * teammate's season totals for that club. A player who played for two clubs
 * is offered once, for the club where he scored more.
 */
export function mockupCast(lines: readonly CastLine[], size = MOCKUP_CAST_SIZE): MockupClub[] {
  const totals = totalsOf(lines);
  const ranked = [...totals.values()].sort((a, b) => b.pts - a.pts || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  const picked: Totals[] = [];
  const players = new Set<string>();
  const clubs = new Set<string>();
  for (const row of ranked) {
    if (row.pts <= 0) break;
    if (players.has(row.id) || clubs.has(row.team)) continue;
    players.add(row.id);
    clubs.add(row.team);
    picked.push(row);
    if (picked.length === size) break;
  }
  return picked.map((row) => ({
    id: row.id,
    name: row.name,
    teamAbbr: row.team,
    mates: matesIn(totals, row.team),
  }));
}

/** Every player's season totals for one club, whether or not the club is in the cast. */
export function clubMates(lines: readonly CastLine[], team: string): MockupMate[] {
  return matesIn(totalsOf(lines), team);
}

function totalsOf(lines: readonly CastLine[]): Map<string, Totals> {
  const totals = new Map<string, Totals>();
  for (const line of lines) add(totals, line);
  return totals;
}

function matesIn(totals: ReadonlyMap<string, Totals>, team: string): MockupMate[] {
  return [...totals.values()].filter((mate) => mate.team === team).map(mateOf);
}

interface Totals {
  id: string;
  name: string;
  team: string;
  position: string;
  date: string;
  pts: number;
  reb: number;
  ast: number;
  fg3m: number | null;
  fga: number | null;
}

function add(totals: Map<string, Totals>, line: CastLine): void {
  const key = `${line.id}|${line.team}`;
  const row = totals.get(key);
  if (!row) {
    totals.set(key, { ...line });
    return;
  }
  row.pts += line.pts;
  row.reb += line.reb;
  row.ast += line.ast;
  if (line.fg3m !== null) row.fg3m = (row.fg3m ?? 0) + line.fg3m;
  if (line.fga !== null) row.fga = (row.fga ?? 0) + line.fga;
  if (line.date > row.date) {
    row.date = line.date;
    row.name = line.name;
    if (line.position.trim()) row.position = line.position;
  }
}

function mateOf(row: Totals): MockupMate {
  return { id: row.id, name: row.name, spot: courtSpot(row.position), pts: row.pts, reb: row.reb, ast: row.ast, fg3m: row.fg3m, fga: row.fga };
}
