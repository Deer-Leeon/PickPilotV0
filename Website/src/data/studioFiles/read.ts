import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { REVISION_COOKIE } from "@/lib/revisionWatch";
import { fromPlayerFile, playerFileNames, type PlayerFile, type PlayerNightFile } from "@/lib/research/broadcast/playerFile";
import { ensureSavedNba, savedNbaRevision } from "../savedNba";
import { phoneSavedFiles, readSupabaseEnv } from "../supabaseEnv";
import type { DataChecks } from "../dataChecks";
import type { PlayerResearch } from "../types";
import type { BuiltNight } from "./build";
import { firstOfFiles } from "./fileDownload";
import type { NbaGameTape, NightFiles, NightKind, SharedFiles, SharedKey, StudioFileKey, StudioManifest } from "./format";
import { olderNightPrices } from "./olderNightPrices";
import { checksFor, currentManifest, packedManifest, readStudioFile, readStudioFileOnce } from "./source";

/** The name a night has when it was worked out here instead of read from a file. */
export const COMPUTED_VERSION = "saved";

function liveReads(): boolean {
  return !phoneSavedFiles() && readSupabaseEnv() !== null && process.env.VITEST !== "true" && process.env.NODE_ENV !== "test";
}

/**
 * The files this request reads, or null when it works from the saved JSON.
 * One request keeps one answer, so a publish in the middle never mixes two saves.
 */
export const studioManifest = cache(async (): Promise<StudioManifest | null> => {
  // The phone build writes the pack from the saved JSON, then the test server reads that pack.
  if (phoneSavedFiles()) return packedManifest();
  if (!liveReads()) return null;
  await connection();
  const seen = Number((await cookies()).get(REVISION_COOKIE)?.value);
  return currentManifest(Number.isFinite(seen) ? seen : 0);
});

/**
 * Ask Storage for the newest save before a live Matchup reads it. Other pages
 * keep the short hold, so a live poll is the one that looks every time.
 */
export async function refreshStudioManifest(): Promise<void> {
  if (!liveReads()) return;
  await connection();
  await currentManifest(Number.MAX_SAFE_INTEGER);
}

/** The save this request reads, with when its prices were last confirmed. */
export async function studioRevision(): Promise<{ revision: number; checked: DataChecks | null }> {
  const manifest = await studioManifest();
  return manifest ? { revision: manifest.revision, checked: checksFor(manifest) } : { revision: 0, checked: null };
}

/** This key's file now, then the copy this deploy carries. */
async function fileNames(key: StudioFileKey): Promise<string[]> {
  const manifest = await studioManifest();
  if (!manifest) return [];
  return [...new Set([manifest.files[key], packedManifest()?.files[key]])].filter((name) => name !== undefined);
}

let computed = new Map<string, unknown>();
let computedRevision = -1;

/** Work a file out from the save. The last resort with keys, and the only path without them. */
async function compute<T>(key: string, build: (builders: typeof import("./build")) => T): Promise<T> {
  await ensureSavedNba();
  if (computedRevision !== savedNbaRevision()) {
    computed = new Map();
    computedRevision = savedNbaRevision();
  }
  if (!computed.has(key)) computed.set(key, build(await import("./build")));
  return computed.get(key) as T;
}

async function firstReadable<T>(key: StudioFileKey, read: (name: string) => Promise<T>): Promise<T | null> {
  return firstOfFiles("Studio file", key, await fileNames(key), read);
}

export async function readShared<K extends SharedKey>(key: K): Promise<SharedFiles[K]> {
  return (await firstReadable(key, (name) => readStudioFile<SharedFiles[K]>(name))) ?? compute(key, (builders) => builders.buildSharedFile(key));
}

export async function readNight<K extends Exclude<NightKind, "night">>(kind: K, date: string): Promise<NightFiles[K]> {
  const key = `${kind}/${date}` as const;
  return (await firstReadable(key, (name) => readStudioFile<NightFiles[K]>(name))) ?? compute(key, (builders) => builders.buildNightFile(kind, date));
}

export interface PlayerNightRead extends Omit<PlayerNightFile, "players" | "partners"> {
  /** The night file's name. It changes when anything on the night does. */
  version: string;
  research: PlayerResearch[];
}

function builtNight(date: string): Promise<BuiltNight> {
  return compute(`night/${date}`, (builders) => builders.buildPlayerNight(date));
}

/** One player's file and the player across from him, from a night with this name. */
export async function readPlayerFiles(date: string, version: string, playerId: string): Promise<PlayerFile[]> {
  if (version === COMPUTED_VERSION) {
    const { board, players } = await builtNight(date);
    return [playerId, board.partners[playerId]].flatMap((id) => (id ? (players.get(id) ?? []) : []));
  }
  const night = await readStudioFile<PlayerNightFile>(version);
  return Promise.all(playerFileNames(night, playerId).map((name) => readStudioFile<PlayerFile>(name)));
}

const pricedRows = olderNightPrices({ read: (name) => readStudioFileOnce<PlayerFile>(name), wait: process.env.NODE_ENV === "development" ? 8_000 : 2_500 });

/** A night's board by name. */
export async function readNightBoard(date: string, version: string): Promise<Omit<PlayerNightFile, "players" | "partners">> {
  if (version === COMPUTED_VERSION) {
    const { games, matchups, rows } = (await builtNight(date)).board;
    return { games, matchups, rows };
  }
  const night = await readStudioFile<PlayerNightFile>(version);
  return { games: night.games, matchups: night.matchups, rows: await pricedRows(night) };
}

async function openNight(date: string, version: string, playerId: string | null): Promise<PlayerNightRead> {
  const [board, files] = await Promise.all([readNightBoard(date, version), playerId ? readPlayerFiles(date, version, playerId) : []]);
  return { ...board, version, research: files.flatMap((file) => fromPlayerFile(file, board) ?? []) };
}

/** The night's board, and research for the named player. */
export async function readPlayerNight(date: string, playerId: string | null): Promise<PlayerNightRead> {
  return (await firstReadable(`night/${date}`, (name) => openNight(date, name, playerId))) ?? openNight(date, COMPUTED_VERSION, playerId);
}

/** One live or final game's saved plays. Null for a scheduled game, or a live or final game with none. */
export async function readNbaGameTape(date: string, gameId: string): Promise<NbaGameTape | null> {
  const key = `game/${date}/${gameId}` as const;
  const packed = await firstReadable(key, (name) => readStudioFile<NbaGameTape>(name));
  if (packed) return packed;
  return compute(key, (builders) => builders.buildNbaGameTape(date, gameId));
}
