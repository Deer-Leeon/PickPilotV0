import type { SavedCbb } from "./savedCbbLoad";
import { SYNC_NIGHTS } from "./tableChanges";

const DATED = ["games", "gameIds", "logs", "odds", "openingOdds", "props", "plays"] as const satisfies readonly (keyof SavedCbb)[];
type DatedKey = (typeof DATED)[number];

export interface CbbTableChanges {
  changed: SavedCbb;
  synced: SavedCbb;
  nightsLeft: number;
}

const EMPTY: SavedCbb = {
  revision: 0,
  clubs: { season: 2026, clubs: [] },
  teams: [],
  games: [],
  logs: [],
  standings: [],
  polls: [],
  odds: [],
  openingOdds: [],
  props: [],
  plays: [],
  teamIds: [],
  gameIds: [],
  playerIds: [],
};

function newRows<T>(before: readonly T[], now: readonly T[]): T[] {
  const have = new Set(before.map((row) => JSON.stringify(row)));
  return now.filter((row) => !have.has(JSON.stringify(row)));
}

/** The college rows to write, newest nights first, or null when the tables are up to date. */
export function tableChangesCbb(previous: SavedCbb | null, saved: SavedCbb, nights = SYNC_NIGHTS): CbbTableChanges | null {
  const before = previous ?? EMPTY;
  const rows: Record<DatedKey, { date: string }[]> = { games: [], gameIds: [], logs: [], odds: [], openingOdds: [], props: [], plays: [] };
  for (const key of DATED) rows[key] = newRows<{ date: string }>(before[key] as { date: string }[], saved[key] as { date: string }[]);
  const dates = [...new Set(DATED.flatMap((key) => rows[key].map((row) => row.date)))].sort().reverse();
  const taken = new Set(dates.slice(0, nights));
  const teams = newRows(before.teams, saved.teams);
  const standings = newRows(before.standings, saved.standings);
  const polls = newRows(before.polls, saved.polls);
  const maps = newRows(before.teamIds, saved.teamIds).length + newRows(before.playerIds, saved.playerIds).length;
  if (taken.size === 0 && teams.length === 0 && standings.length === 0 && polls.length === 0 && maps === 0) return null;

  const changed: SavedCbb = { ...saved, teams: teams.length > 0 ? saved.teams : before.teams, standings: standings.length > 0 ? saved.standings : [], polls: polls.length > 0 ? saved.polls : [] };
  const synced: SavedCbb = { ...saved };
  for (const key of DATED) {
    const now: readonly { date: string }[] = saved[key] as { date: string }[];
    const old: readonly { date: string }[] = before[key] as { date: string }[];
    Object.assign(changed, { [key]: rows[key].filter((row) => taken.has(row.date)) });
    const pending = new Set(dates.slice(nights));
    Object.assign(synced, { [key]: [...now.filter((row) => !pending.has(row.date)), ...old.filter((row) => pending.has(row.date))] });
  }
  return { changed, synced, nightsLeft: Math.max(0, dates.length - nights) };
}
