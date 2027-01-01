import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { nbaDir } from "./dataPaths";
import type { SavedAdvanced, SavedProp, SavedShotZone, SavedTeamAverage, SavedTracking } from "./fixtures/nba/realGoatFeeds";
import type { SavedGameId, SavedInjuryReport, SavedLineup, SavedPlayerGame } from "./fixtures/nba/realGoat";
import type { SavedRosterPlayer } from "./fixtures/nba/realRosters";
import type { SavedGameLine } from "./fixtures/nba/realLines";
import type { RealScheduleRow } from "./fixtures/nba/realSchedule";
import type { SavedStanding } from "./fixtures/nba/realStandings";
import { REVISION_TIMEOUT_MS, SNAPSHOT_DOWNLOAD_TIMEOUT_MS, snapshotCoversRevision, snapshotIsFresh, withTimeout } from "./nbaLoadPolicy";
import { readNbaSnapshot, readPublishedRevision } from "./nbaSnapshot";
import { phoneSavedFiles, readSupabaseEnv } from "./supabaseEnv";
import { supabaseReader } from "./supabaseClient";
import type { SupabaseClient } from "@supabase/supabase-js";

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
  tracking: SavedTracking[];
  standings: SavedStanding[];
  gameIds: SavedGameId[];
  rosters: SavedRosterPlayer[];
}

let snapshot: SavedNba | null = null;
let loading: Promise<SavedNba> | null = null;
let lastCheckedAt = 0;

function fixturePath(name: string): string {
  return resolve(nbaDir(), name);
}

function readJson<T>(name: string): T {
  return JSON.parse(readFileSync(fixturePath(name), "utf8")) as T;
}

/** An older save with no roster file lists nobody extra. */
function readRosters(): SavedRosterPlayer[] {
  try {
    const rows = readJson<SavedRosterPlayer[]>("real-rosters.json");
    return Array.isArray(rows) ? rows : [];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

/** An older save with no tracking file lists nobody. */
function readTracking(): SavedTracking[] {
  try {
    const rows = readJson<SavedTracking[]>("real-tracking.json");
    return Array.isArray(rows) ? rows : [];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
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
    tracking: readTracking(),
    standings: readJson("real-standings.json"),
    gameIds: readJson("real-game-ids.json"),
    rosters: readRosters(),
  };
}

/** Schedule and prices only. A live publish builds the season scores from these. */
export function readSavedNbaLiveFromFiles(): SavedNba {
  return {
    revision: 0,
    schedule: readJson("real-schedule.json"),
    lines: readJson("real-lines.json"),
    bdlLines: readJson("real-bdl-lines.json"),
    logs: [],
    lineups: [],
    injuries: { savedAt: null, entries: [] },
    props: [],
    zones: [],
    averages: [],
    advanced: [],
    tracking: [],
    standings: [],
    gameIds: [],
    rosters: [],
  };
}

function supabaseReady(): boolean {
  return readSupabaseEnv() !== null;
}

/** Tests keep the committed JSON, even when this machine has Supabase keys. */
function savedFilesOnly(): boolean {
  return phoneSavedFiles() || !supabaseReady() || process.env.VITEST === "true" || process.env.NODE_ENV === "test";
}

async function downloadPublished(client: SupabaseClient): Promise<SavedNba | null> {
  return withTimeout(readNbaSnapshot(client).catch(() => null), SNAPSHOT_DOWNLOAD_TIMEOUT_MS);
}

async function liveRevision(client: SupabaseClient): Promise<number | null> {
  return withTimeout(readPublishedRevision(client), REVISION_TIMEOUT_MS);
}

/**
 * Load the whole NBA save. A page only needs it when a small file it asked for
 * is missing from Storage and from the deploy. With Supabase keys, this is the
 * published Storage snapshot. Without keys, and in tests, it is the saved JSON files.
 *
 * A page does not wait on `data_revision`. That row is what an open page
 * subscribes to. The revision file is read first. A check that misses its
 * timeout keeps the snapshot already loaded, because a down Storage host
 * must not hold the page. The snapshot is downloaded when that file says the
 * loaded copy is behind. A download that misses its timeout keeps the loaded
 * snapshot, or the saved JSON files when nothing is loaded yet.
 */
export async function ensureSavedNba(): Promise<SavedNba> {
  if (savedFilesOnly()) {
    snapshot ??= readSavedNbaFromFiles();
    return snapshot;
  }
  if (loading) return loading;
  if (snapshot && snapshotIsFresh(lastCheckedAt, Date.now())) return snapshot;
  loading = (async () => {
    const client = supabaseReader();
    if (!client) {
      snapshot = readSavedNbaFromFiles();
      return snapshot;
    }
    if (snapshot) {
      lastCheckedAt = Date.now();
      const revision = await liveRevision(client);
      // A timed-out check is not a reason to download. Storage is what just failed.
      if (revision === null || snapshotCoversRevision(snapshot.revision, revision)) return snapshot;
      const published = await downloadPublished(client);
      if (published) {
        snapshot = published;
      }
      return snapshot;
    }
    const published = await downloadPublished(client);
    if (published) {
      snapshot = published;
      lastCheckedAt = Date.now();
      return snapshot;
    }
    // Storage did not answer. The saved files are in this deploy, so the board still opens.
    snapshot = readSavedNbaFromFiles();
    lastCheckedAt = Date.now();
    return snapshot;
  })().finally(() => {
    loading = null;
  });
  return loading;
}

/** Load the saved JSON whatever keys this machine has. The publisher and the build work from the files, never from Storage. */
export function ensureSavedNbaFromFiles(live = false): SavedNba {
  snapshot = live ? readSavedNbaLiveFromFiles() : readSavedNbaFromFiles();
  return snapshot;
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
