import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { REVISION_COOKIE } from "@/lib/revisionWatch";
import { ensureSavedCbb, readSavedCbbFromFiles, savedCbbForStudio, type SavedCbb } from "../savedCbbLoad";
import { phoneSavedFiles, readSupabaseEnv } from "../supabaseEnv";
import type { DataChecks } from "../dataChecks";
import { firstOfFiles } from "../studioFiles/fileDownload";
import type { StudioManifest } from "../studioFiles/format";
import {
  buildCbbClubFile,
  buildCbbGameTape,
  buildCbbLeadersFile,
  buildCbbPropsFile,
  buildCbbSharedFile,
  cbbClubKey,
  cbbGameKey,
  cbbLeadersKey,
  cbbPropsKey,
  type CbbClubFile,
  type CbbGameTape,
  type CbbLeadersFile,
  type CbbPropsFile,
  type CbbSharedFiles,
  type CbbSharedKey,
} from "./build";
import { cbbChecksFor, currentCbbManifest, packedCbbManifest, readCbbStudioFile } from "./source";

function liveReads(): boolean {
  return !phoneSavedFiles() && readSupabaseEnv() !== null && process.env.VITEST !== "true" && process.env.NODE_ENV !== "test";
}

/**
 * The college files this request reads, or null when it works from the saved JSON.
 * One request keeps one answer, so a publish in the middle never mixes two saves.
 */
export const cbbStudioManifest = cache(async (): Promise<StudioManifest | null> => {
  // The phone build writes the pack from the saved JSON, then the test server reads that pack.
  if (phoneSavedFiles()) return packedCbbManifest();
  if (!liveReads()) return null;
  await connection();
  const seen = Number((await cookies()).get(REVISION_COOKIE)?.value);
  return currentCbbManifest(Number.isFinite(seen) ? seen : 0);
});

/** The college save this request reads, with when its prices were last confirmed. */
export async function cbbStudioRevision(): Promise<{ revision: number; checked: DataChecks | null }> {
  const manifest = await cbbStudioManifest();
  return manifest ? { revision: manifest.revision, checked: cbbChecksFor(manifest) } : { revision: 0, checked: null };
}

async function fileNames(key: string): Promise<string[]> {
  const manifest = await cbbStudioManifest();
  if (!manifest) return [];
  return [...new Set([manifest.files[key], packedCbbManifest()?.files[key]])].filter((name) => name !== undefined);
}

let computed = new Map<string, unknown>();
let computedRevision = -1;
let studioSave: SavedCbb | null = null;
let fullSave: SavedCbb | null = null;

async function studioCbb(): Promise<SavedCbb> {
  if (!liveReads()) return savedCbbForStudio(readSavedCbbFromFiles());
  studioSave = savedCbbForStudio(await ensureSavedCbb());
  return studioSave;
}

/** The full college save, including plays. Club boxes, tapes, polls and club-game totals are built from this. */
async function researchCbb(): Promise<SavedCbb> {
  if (!liveReads()) return readSavedCbbFromFiles();
  fullSave = await ensureSavedCbb();
  return fullSave;
}

function remember(revision: number): void {
  if (computedRevision !== revision) {
    computed = new Map();
    computedRevision = revision;
  }
}

/** Work a file out from the college save. The last resort with keys, and the only path without them. */
async function compute<K extends CbbSharedKey>(key: K): Promise<CbbSharedFiles[K]> {
  const saved = key === "polls" || key === "club-totals" ? await researchCbb() : await studioCbb();
  remember(saved.revision);
  if (!computed.has(key)) computed.set(key, buildCbbSharedFile(saved, key));
  return computed.get(key) as CbbSharedFiles[K];
}

async function firstReadable<T>(key: string, read: (name: string) => Promise<T>): Promise<T | null> {
  return firstOfFiles("College Studio file", key, await fileNames(key), read);
}

export async function readCbbShared<K extends CbbSharedKey>(key: K): Promise<CbbSharedFiles[K]> {
  return (await firstReadable(key, (name) => readCbbStudioFile<CbbSharedFiles[K]>(name))) ?? compute(key);
}

/** One club's box rows. Null when the save has none for that club. */
export async function readCbbClub(teamId: string): Promise<CbbClubFile | null> {
  const key = cbbClubKey(teamId);
  const packed = await firstReadable(key, (name) => readCbbStudioFile<CbbClubFile>(name));
  if (packed) return packed;
  const saved = await researchCbb();
  remember(saved.revision);
  if (!computed.has(key)) computed.set(key, buildCbbClubFile(saved, teamId));
  return (computed.get(key) as CbbClubFile | null) ?? null;
}

/** One final's halves and plays. Null for a scheduled game or a final with neither. */
export async function readCbbGameTape(date: string, gameId: string): Promise<CbbGameTape | null> {
  const key = cbbGameKey(date, gameId);
  const packed = await firstReadable(key, (name) => readCbbStudioFile<CbbGameTape>(name));
  if (packed) return packed;
  const saved = await researchCbb();
  remember(saved.revision);
  if (!computed.has(key)) computed.set(key, buildCbbGameTape(saved, date, gameId));
  return (computed.get(key) as CbbGameTape | null) ?? null;
}

/** That night's matched college props. A night with none is an empty list. */
export async function readCbbProps(date: string): Promise<CbbPropsFile> {
  const key = cbbPropsKey(date);
  const packed = await firstReadable(key, (name) => readCbbStudioFile<CbbPropsFile>(name));
  if (packed) return packed;
  const saved = await researchCbb();
  remember(saved.revision);
  if (!computed.has(key)) computed.set(key, buildCbbPropsFile(saved, date));
  return computed.get(key) as CbbPropsFile;
}

/** That night's college Leaders rows. A night with none is an empty list. */
export async function readCbbLeaders(date: string): Promise<CbbLeadersFile> {
  const key = cbbLeadersKey(date);
  const packed = await firstReadable(key, (name) => readCbbStudioFile<CbbLeadersFile>(name));
  if (packed) return packed;
  const saved = await researchCbb();
  remember(saved.revision);
  if (!computed.has(key)) computed.set(key, buildCbbLeadersFile(saved, date));
  return computed.get(key) as CbbLeadersFile;
}
