import { resolve } from "node:path";
import { cacheLife } from "next/cache";
import type { DataChecks } from "../dataChecks";
import { withTimeout } from "../nbaLoadPolicy";
import { supabaseReader } from "../supabaseClient";
import { decodeStudioFile, newerManifest, type StudioManifest, type StudioRevision } from "./format";
import { MISSED_FILE_LIFE, patientDownload, storageWaits, studioFileReader } from "./fileDownload";
import { lookForManifest } from "./lookForManifest";
import { manifestDue } from "./manifestDue";
import { openStudioPack, STUDIO_PACK_DIR, type StudioPack } from "./pack";
import { downloadManifest, downloadRevision, downloadStudioFile } from "./storage";

/** How long a manifest is used before Storage is asked again. */
const MANIFEST_FRESH_MS = 3_000;
/** The dev server is one process on a slower connection. It waits longer and keeps files in its own memory. */
const LOCAL = process.env.NODE_ENV === "development";
const WAITS = storageWaits(LOCAL);
/** How long pages go without asking a Storage that did not answer. */
const STORAGE_DOWN_MS = 15_000;

let pack: StudioPack | null | undefined;
let stored: StudioManifest | null = null;
/** The last small file read, for its check times. */
let latest: StudioRevision | null = null;
/** Until when the held manifest is used without asking. */
let freshUntil = 0;
/** Until when Storage is left alone after it did not answer. */
let downUntil = 0;
let askedAt = 0;
let checking: Promise<void> | null = null;

function studioPack(): StudioPack | null {
  if (pack === undefined) pack = openStudioPack(resolve(/* turbopackIgnore: true */ process.cwd(), STUDIO_PACK_DIR));
  return pack;
}

function heldManifest(): StudioManifest | null {
  return newerManifest(studioPack()?.manifest ?? null, stored);
}

/** Ask Storage what is current. `behind` is true when a reader has seen newer data than this server holds. */
function checkManifest(behind: boolean): Promise<void> {
  checking ??= (async () => {
    const client = supabaseReader();
    if (!client) return;
    askedAt = Date.now();
    try {
      const signal = AbortSignal.timeout(WAITS.manifestLimit);
      const found = await lookForManifest({ held: heldManifest()?.revision ?? 0, behind, revision: () => downloadRevision(client, signal), manifest: () => downloadManifest(client, signal) });
      stored = newerManifest(stored, found.manifest);
      latest = found.revision ?? latest;
      freshUntil = Date.now() + MANIFEST_FRESH_MS;
      downUntil = 0;
    } catch {
      // Storage did not answer. The last manifest, or the deploy's own, opens the page meanwhile.
      downUntil = Date.now() + STORAGE_DOWN_MS;
    }
  })().finally(() => {
    checking = null;
  });
  return checking;
}

/**
 * The files to read now, or null when neither Storage nor this deploy has any.
 * `seen` is the newest revision the reader's browser has met. Each server holds
 * its own manifest, so one that is behind the reader asks Storage first.
 */
export async function currentManifest(seen = 0): Promise<StudioManifest | null> {
  const arrived = Date.now();
  // The second look is for a check that was already under way when this reader arrived.
  for (let look = 0; look < 2; look += 1) {
    const held = heldManifest()?.revision ?? 0;
    if (!manifestDue({ now: Date.now(), arrived, freshUntil, downUntil, askedAt, held, seen })) break;
    // A reader who is ahead of this server has a page on screen already, so the wait can be longer.
    const answered = await withTimeout(checkManifest(held < seen).then(() => true), held < seen ? WAITS.behind : WAITS.manifest);
    if (!answered) {
      // It ran past its wait. It carries on, and the next pages do not wait for it.
      downUntil = Date.now() + STORAGE_DOWN_MS;
      break;
    }
  }
  return heldManifest();
}

/** When the prices in this manifest were last confirmed, or null when that is not known. Times for a later save say nothing about this one. */
export function checksFor(manifest: StudioManifest): DataChecks | null {
  return latest && latest.revision <= manifest.revision ? latest.checked : null;
}

/** This deploy's own files. Every one of them can be read without Storage. */
export function packedManifest(): StudioManifest | null {
  return studioPack()?.manifest ?? null;
}

/** One file from Storage, or null when Storage does not give it. */
function fetchFile(hash: string): Promise<Uint8Array | null> {
  const client = supabaseReader();
  if (!client) return Promise.resolve(null);
  return patientDownload((signal) => downloadStudioFile(client, hash, signal), WAITS);
}

/**
 * A file from Storage, kept in the cache every server shares. Its name is its
 * content, so it never goes stale. It is kept compressed, because that cache
 * limits how large one entry can be. A miss comes back as null and is not kept.
 */
async function storedFile(hash: string): Promise<string | null> {
  "use cache: remote";
  const bytes = await fetchFile(hash);
  if (!bytes) {
    cacheLife(MISSED_FILE_LIFE);
    return null;
  }
  cacheLife("max");
  return Buffer.from(bytes).toString("base64");
}

/** One of many files read for a part of it. It stays out of the caches, so the files pages open next keep their place. */
export async function readStudioFileOnce<T>(hash: string): Promise<T> {
  const bytes = studioPack()?.read(hash) ?? (await fetchFile(hash));
  if (!bytes) throw new Error(`Studio file ${hash} did not download.`);
  return decodeStudioFile<T>(bytes);
}

// The dev server would hold a missed file in that cache for minutes, so it reads Storage itself.
export const readStudioFile = studioFileReader({
  label: "Studio file",
  packed: (hash) => studioPack()?.read(hash) ?? null,
  download: fetchFile,
  shared: LOCAL ? null : storedFile,
  waits: WAITS,
});
