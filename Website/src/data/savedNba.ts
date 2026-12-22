import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { SavedAdvanced, SavedProp, SavedShotZone, SavedTeamAverage } from "./fixtures/nba/realGoatFeeds";
import type { SavedGameId, SavedInjuryReport, SavedLineup, SavedPlayerGame } from "./fixtures/nba/realGoat";
import type { SavedGameLine } from "./fixtures/nba/realLines";
import type { RealScheduleRow } from "./fixtures/nba/realSchedule";
import type { SavedStanding } from "./fixtures/nba/realStandings";
import { loadSavedNbaFromSupabase } from "./loadNbaFromSupabase";
import { readNbaSnapshot } from "./nbaSnapshot";
import { readSupabaseEnv } from "./supabaseEnv";
import { readDataRevision, supabaseReader } from "./supabaseClient";

export interface SavedNba {
  revision: number;
  schedule: RealScheduleRow[];
  lines: SavedGameLine[];
  bdlLines: SavedGameLine[];
  logs: SavedPlayerGame[];
  lineups: SavedLineup[];
  injuries: SavedInjuryReport;
  props: SavedProp[];
  zones: SavedShotZone[];
  averages: SavedTeamAverage[];
  advanced: SavedAdvanced[];
  standings: SavedStanding[];
  gameIds: SavedGameId[];
}

let snapshot: SavedNba | null = null;
let loading: Promise<SavedNba> | null = null;
/** The data_revision already fetched for. A snapshot that is still behind is not downloaded again on every page. */
let checkedRevision = -1;

function fixturePath(name: string): string {
  return resolve(dirname(fileURLToPath(import.meta.url)), "fixtures/nba", name);
}

function readJson<T>(name: string): T {
  return JSON.parse(readFileSync(fixturePath(name), "utf8")) as T;
}

/** The committed JSON files. Tests and a machine without keys still use these. */
export function readSavedNbaFromFiles(): SavedNba {
  return {
    revision: 0,
    schedule: readJson("real-schedule.json"),
    lines: readJson("real-lines.json"),
    bdlLines: readJson("real-bdl-lines.json"),
    logs: readJson("real-player-games.json"),
    lineups: readJson("real-lineups.json"),
    injuries: readJson("real-injuries.json"),
    props: readJson("real-props.json"),
    zones: readJson("real-shot-zones.json"),
    averages: readJson("real-team-averages.json"),
    advanced: readJson("real-advanced.json"),
    standings: readJson("real-standings.json"),
    gameIds: readJson("real-game-ids.json"),
  };
}

function supabaseReady(): boolean {
  return readSupabaseEnv() !== null;
}

/** Tests keep the committed JSON, even when this machine has Supabase keys. */
function savedFilesOnly(): boolean {
  return !supabaseReady() || process.env.VITEST === "true" || process.env.NODE_ENV === "test";
}

/**
 * Load the NBA snapshot the pages read. With Supabase keys, this is the
 * published Storage snapshot, or the tables when that snapshot is missing.
 * Without keys, and in tests, it is the saved JSON files.
 */
export async function ensureSavedNba(): Promise<SavedNba> {
  if (savedFilesOnly()) {
    snapshot ??= readSavedNbaFromFiles();
    return snapshot;
  }
  if (loading) return loading;
  loading = (async () => {
    const client = supabaseReader();
    if (!client) {
      snapshot = readSavedNbaFromFiles();
      return snapshot;
    }
    const revision = await readDataRevision(client);
    if (snapshot && snapshot.revision >= revision) return snapshot;
    if (snapshot && checkedRevision === revision) return snapshot;
    const published = await readNbaSnapshot(client);
    checkedRevision = revision;
    // The published snapshot is the copy the pages read. Paging the tables
    // holds the board on the skeleton, so a snapshot that is one publish
    // behind still wins over that scan.
    if (published) {
      snapshot = published;
      return snapshot;
    }
    snapshot = await loadSavedNbaFromSupabase(client, revision);
    return snapshot;
  })().finally(() => {
    loading = null;
  });
  return loading;
}

/** The snapshot already loaded for this request. JSON files fill in when keys are absent. */
export function savedNba(): SavedNba {
  if (snapshot) return snapshot;
  if (!savedFilesOnly()) {
    throw new Error("NBA data from Supabase is not loaded yet.");
  }
  snapshot = readSavedNbaFromFiles();
  return snapshot;
}

export function savedNbaRevision(): number {
  return savedNba().revision;
}
