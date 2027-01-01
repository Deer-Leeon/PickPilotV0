import type { SavedNba } from "./savedNba";

/** Lists whose rows name a night. A night's rows are written together. */
const DATED = ["schedule", "gameIds", "logs", "lineups", "lines", "bdlLines", "props", "advanced", "zones", "tracking"] as const satisfies readonly (keyof SavedNba)[];
type DatedKey = (typeof DATED)[number];

/** Nights written in one run. A first copy, or a long outage, is worked off over several runs. */
export const SYNC_NIGHTS = 14;

export interface TableChanges {
  /** Only the rows that differ from the last copy written. */
  changed: SavedNba;
  /** What the tables hold once `changed` is written. Kept only after it was. */
  synced: SavedNba;
  /** Nights left for the next run. */
  nightsLeft: number;
}

const EMPTY: SavedNba = {
  revision: 0, schedule: [], lines: [], bdlLines: [], logs: [], lineups: [], injuries: { savedAt: null, entries: [] }, props: [], zones: [], averages: [], advanced: [], tracking: [], standings: [], gameIds: [], rosters: [], playTypes: [],
};

function newRows<T>(before: readonly T[], now: readonly T[]): T[] {
  const have = new Set(before.map((row) => JSON.stringify(row)));
  return now.filter((row) => !have.has(JSON.stringify(row)));
}

/** The rows to write, newest nights first, or null when the tables are up to date. */
export function tableChanges(previous: SavedNba | null, saved: SavedNba, nights = SYNC_NIGHTS): TableChanges | null {
  const before = previous ?? EMPTY;
  const rows: Record<DatedKey, { date: string }[]> = { schedule: [], gameIds: [], logs: [], lineups: [], lines: [], bdlLines: [], props: [], advanced: [], zones: [], tracking: [] };
  for (const key of DATED) rows[key] = newRows<{ date: string }>(before[key], saved[key]);
  const dates = [...new Set(DATED.flatMap((key) => rows[key].map((row) => row.date)))].sort().reverse();
  const taken = new Set(dates.slice(0, nights));
  const injuries = newRows(before.injuries.entries, saved.injuries.entries).length > 0 || before.injuries.entries.length !== saved.injuries.entries.length;
  const averages = newRows(before.averages, saved.averages);
  const standings = newRows(before.standings, saved.standings);
  const rosters = newRows(before.rosters, saved.rosters).length > 0 || before.rosters.length !== saved.rosters.length;
  if (taken.size === 0 && !injuries && averages.length === 0 && standings.length === 0 && !rosters) return null;

  const changed: SavedNba = { ...saved, averages, standings, injuries: injuries ? saved.injuries : EMPTY.injuries, rosters: rosters ? saved.rosters : EMPTY.rosters };
  const synced: SavedNba = { ...saved };
  for (const key of DATED) {
    const now: readonly { date: string }[] = saved[key];
    const old: readonly { date: string }[] = before[key];
    Object.assign(changed, { [key]: rows[key].filter((row) => taken.has(row.date)) });
    const pending = new Set(dates.slice(nights));
    Object.assign(synced, { [key]: [...now.filter((row) => !pending.has(row.date)), ...old.filter((row) => pending.has(row.date))] });
  }
  return { changed, synced, nightsLeft: Math.max(0, dates.length - nights) };
}
