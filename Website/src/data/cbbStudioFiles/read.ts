import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { REVISION_COOKIE } from "@/lib/revisionWatch";
import { ensureSavedCbb, readSavedCbbFromFiles, savedCbbForStudio, type SavedCbb } from "../savedCbbLoad";
import { phoneSavedFiles, readSupabaseEnv } from "../supabaseEnv";
import type { DataChecks } from "../dataChecks";
import type { StudioManifest } from "../studioFiles/format";
import { buildCbbSharedFile, type CbbSharedFiles, type CbbSharedKey } from "./build";
import { cbbChecksFor, currentCbbManifest, packedCbbManifest, readCbbStudioFile } from "./source";

function liveReads(): boolean {
  return !phoneSavedFiles() && readSupabaseEnv() !== null && process.env.VITEST !== "true" && process.env.NODE_ENV !== "test";
}

/**
 * The college files this request reads, or null when it works from the saved JSON.
 * One request keeps one answer, so a publish in the middle never mixes two saves.
 */
export const cbbStudioManifest = cache(async (): Promise<StudioManifest | null> => {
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

async function fileNames(key: CbbSharedKey): Promise<string[]> {
  const manifest = await cbbStudioManifest();
  if (!manifest) return [];
  return [...new Set([manifest.files[key], packedCbbManifest()?.files[key]])].filter((name) => name !== undefined);
}

let computed = new Map<string, unknown>();
let computedRevision = -1;
let studioSave: SavedCbb | null = null;

async function studioCbb(): Promise<SavedCbb> {
  if (!liveReads()) return savedCbbForStudio(readSavedCbbFromFiles());
  studioSave = savedCbbForStudio(await ensureSavedCbb());
  return studioSave;
}

/** Work a file out from the college save. The last resort with keys, and the only path without them. */
async function compute<K extends CbbSharedKey>(key: K): Promise<CbbSharedFiles[K]> {
  const saved = await studioCbb();
  if (computedRevision !== saved.revision) {
    computed = new Map();
    computedRevision = saved.revision;
  }
  if (!computed.has(key)) computed.set(key, buildCbbSharedFile(saved, key));
  return computed.get(key) as CbbSharedFiles[K];
}

async function firstReadable<T>(key: CbbSharedKey, read: (name: string) => Promise<T>): Promise<T | null> {
  for (const name of await fileNames(key)) {
    try {
      return await read(name);
    } catch (error) {
      console.error(`College Studio file ${key} (${name}) was not readable.`, error);
    }
  }
  return null;
}

export async function readCbbShared<K extends CbbSharedKey>(key: K): Promise<CbbSharedFiles[K]> {
  return (await firstReadable(key, (name) => readCbbStudioFile<CbbSharedFiles[K]>(name))) ?? compute(key);
}
