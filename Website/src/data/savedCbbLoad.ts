import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cbbDir } from "./dataPaths";
import { uniqueSavedCbbGames, type SavedCbbClubs, type SavedCbbGame, type SavedCbbOdds, type SavedCbbPlayerGame, type SavedCbbPlayGame, type SavedCbbPoll, type SavedCbbProp, type SavedCbbStanding, type SavedCbbTeam } from "./fixtures/cbb/savedCbb";
import { uniqueSavedCbbIds, type SavedCbbIdMap } from "./fixtures/cbb/savedCbbGoat";
import { REVISION_TIMEOUT_MS, SNAPSHOT_DOWNLOAD_TIMEOUT_MS, snapshotCoversRevision, snapshotIsFresh, withTimeout } from "./nbaLoadPolicy";
import { readCbbSnapshot, readCbbPublishedRevision } from "./cbbSnapshot";
import { phoneSavedFiles, readSupabaseEnv } from "./supabaseEnv";
import { supabaseReader } from "./supabaseClient";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface SavedCbb {
  revision: number;
  clubs: SavedCbbClubs;
  teams: SavedCbbTeam[];
  games: SavedCbbGame[];
  logs: SavedCbbPlayerGame[];
  standings: SavedCbbStanding[];
  polls: SavedCbbPoll[];
  odds: SavedCbbOdds[];
  openingOdds: SavedCbbOdds[];
  props: SavedCbbProp[];
  plays: SavedCbbPlayGame[];
  teamIds: SavedCbbIdMap[];
  gameIds: SavedCbbIdMap[];
  playerIds: SavedCbbIdMap[];
}

let snapshot: SavedCbb | null = null;
let loading: Promise<SavedCbb> | null = null;
let lastCheckedAt = 0;

function fixturePath(name: string): string {
  return resolve(cbbDir(), name);
}

function readJson<T>(name: string, fallback: T): T {
  try {
    return JSON.parse(readFileSync(fixturePath(name), "utf8")) as T;
  } catch {
    return fallback;
  }
}

/** One saved row per game, including a save that stored the same tip twice. */
export function uniqueSavedCbbSave(saved: SavedCbb): SavedCbb {
  const games = uniqueSavedCbbGames(saved.games);
  const props = Array.isArray(saved.props) ? saved.props : [];
  if (games.length === saved.games.length && uniqueSavedCbbIds(saved.gameIds).length === saved.gameIds.length && props === saved.props) return saved;
  const ids = new Set(games.map((game) => game.id));
  return {
    ...saved,
    games,
    gameIds: uniqueSavedCbbIds(saved.gameIds).filter((row) => ids.has(row.id)),
    props,
  };
}

/** The committed JSON files. Tests and a machine without keys still use these. */
export function readSavedCbbFromFiles(): SavedCbb {
  return uniqueSavedCbbSave({
    revision: 0,
    clubs: readJson("clubs.json", { season: 2026, clubs: [] }),
    teams: readJson("teams.json", []),
    games: readJson("games.json", []),
    logs: readJson("player-games.json", []),
    standings: readJson("standings.json", []),
    polls: readJson("polls.json", []),
    odds: readJson("odds.json", []),
    openingOdds: readJson("opening-odds.json", []),
    props: readJson("props.json", []),
    plays: readJson("plays.json", []),
    teamIds: readJson("team-ids.json", []),
    gameIds: readJson("game-ids.json", []),
    playerIds: readJson("player-ids.json", []),
  });
}

function supabaseReady(): boolean {
  return readSupabaseEnv() !== null;
}

/** Tests keep the committed JSON, even when this machine has Supabase keys. */
function savedFilesOnly(): boolean {
  return phoneSavedFiles() || !supabaseReady() || process.env.VITEST === "true" || process.env.NODE_ENV === "test";
}

async function downloadPublished(client: SupabaseClient): Promise<SavedCbb | null> {
  return withTimeout(readCbbSnapshot(client).catch(() => null), SNAPSHOT_DOWNLOAD_TIMEOUT_MS);
}

async function liveRevision(client: SupabaseClient): Promise<number | null> {
  return withTimeout(readCbbPublishedRevision(client), REVISION_TIMEOUT_MS);
}

/**
 * Load the whole college save. With Supabase keys, this is the published
 * Storage snapshot. Without keys, and in tests, it is the saved JSON files.
 * A timed-out check keeps the snapshot already loaded. A missing snapshot
 * falls back to the saved files in this deploy.
 */
export async function ensureSavedCbb(): Promise<SavedCbb> {
  if (savedFilesOnly()) {
    snapshot ??= readSavedCbbFromFiles();
    return snapshot;
  }
  if (loading) return loading;
  if (snapshot && snapshotIsFresh(lastCheckedAt, Date.now())) return snapshot;
  loading = (async () => {
    const client = supabaseReader();
    if (!client) {
      snapshot = readSavedCbbFromFiles();
      return snapshot;
    }
    if (snapshot) {
      lastCheckedAt = Date.now();
      const revision = await liveRevision(client);
      if (revision === null || snapshotCoversRevision(snapshot.revision, revision)) return snapshot;
      const published = await downloadPublished(client);
      if (published) snapshot = published;
      return snapshot;
    }
    const published = await downloadPublished(client);
    if (published) {
      snapshot = published;
      lastCheckedAt = Date.now();
      return snapshot;
    }
    snapshot = readSavedCbbFromFiles();
    lastCheckedAt = Date.now();
    return snapshot;
  })().finally(() => {
    loading = null;
  });
  return loading;
}

/** Load the saved JSON whatever keys this machine has. The publisher works from the files, never from Storage. */
export function ensureSavedCbbFromFiles(): SavedCbb {
  snapshot = readSavedCbbFromFiles();
  return snapshot;
}

/** The college save Studio builds from. Plays stay out: pages never unpack them. */
export function savedCbbForStudio(saved: SavedCbb): SavedCbb {
  return saved.plays.length === 0 ? saved : { ...saved, plays: [] };
}

/** The snapshot already loaded for this request. JSON files fill in when keys are absent. */
export function savedCbb(): SavedCbb {
  if (snapshot) return snapshot;
  if (!savedFilesOnly()) {
    throw new Error("College data from Supabase is not loaded yet.");
  }
  snapshot = readSavedCbbFromFiles();
  return snapshot;
}
