import { resolve } from "node:path";
import { cacheLife } from "next/cache";
import type { DataChecks } from "../dataChecks";
import { withTimeout } from "../nbaLoadPolicy";
import { supabaseReader } from "../supabaseClient";
import { CBB_SNAPSHOT_BUCKET } from "../cbbSnapshot";
import { decodeStudioFile, newerManifest, type StudioManifest, type StudioRevision } from "../studioFiles/format";
import { lookForManifest } from "../studioFiles/lookForManifest";
import { manifestDue } from "../studioFiles/manifestDue";
import { openStudioPack, type StudioPack } from "../studioFiles/pack";
import { downloadManifest, downloadRevision, downloadStudioFile } from "../studioFiles/storage";
import { CBB_STUDIO_PACK_DIR } from "./build";

/** How long a manifest is used before Storage is asked again. */
const MANIFEST_FRESH_MS = 3_000;
/** A slow manifest must not hold a page. The last one stays, and the new one is kept when it lands. */
const MANIFEST_WAIT_MS = 800;
/** The same wait for a page that refreshes because newer data was published. */
const BEHIND_WAIT_MS = 2_500;
/** When a check is given up. The page that started it stays open until then. */
const MANIFEST_LIMIT_MS = 4_000;
/** How long pages go without asking a Storage that did not answer. */
const STORAGE_DOWN_MS = 15_000;
const FILE_WAIT_MS = 5_000;
/** Decoded files kept in this server's memory. */
const MEMORY_LIMIT = 60;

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
const memory = new Map<string, unknown>();

function studioPack(): StudioPack | null {
  if (pack === undefined) pack = openStudioPack(resolve(/* turbopackIgnore: true */ process.cwd(), CBB_STUDIO_PACK_DIR));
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
      const signal = AbortSignal.timeout(MANIFEST_LIMIT_MS);
      const found = await lookForManifest({
        held: heldManifest()?.revision ?? 0,
        behind,
        revision: () => downloadRevision(client, signal, CBB_SNAPSHOT_BUCKET),
        manifest: () => downloadManifest(client, signal, CBB_SNAPSHOT_BUCKET),
      });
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
export async function currentCbbManifest(seen = 0): Promise<StudioManifest | null> {
  const arrived = Date.now();
  for (let look = 0; look < 2; look += 1) {
    const held = heldManifest()?.revision ?? 0;
    if (!manifestDue({ now: Date.now(), arrived, freshUntil, downUntil, askedAt, held, seen })) break;
    const answered = await withTimeout(checkManifest(held < seen).then(() => true), held < seen ? BEHIND_WAIT_MS : MANIFEST_WAIT_MS);
    if (!answered) {
      downUntil = Date.now() + STORAGE_DOWN_MS;
      break;
    }
  }
  return heldManifest();
}

/** When the prices in this manifest were last confirmed, or null when that is not known. */
export function cbbChecksFor(manifest: StudioManifest): DataChecks | null {
  return latest && latest.revision <= manifest.revision ? latest.checked : null;
}

/** This deploy's own college files. Every one of them can be read without Storage. */
export function packedCbbManifest(): StudioManifest | null {
  return studioPack()?.manifest ?? null;
}

/**
 * A college file from Storage, kept in the cache every server shares. Its name
 * is its content, so it never goes stale.
 */
async function storedCbbFile(hash: string): Promise<string> {
  "use cache: remote";
  cacheLife("max");
  const client = supabaseReader();
  if (!client) throw new Error("Supabase is not set up.");
  const bytes = await withTimeout(downloadStudioFile(client, hash, CBB_SNAPSHOT_BUCKET), FILE_WAIT_MS);
  if (!bytes) throw new Error(`College Studio file ${hash} did not download.`);
  return Buffer.from(bytes).toString("base64");
}

export async function readCbbStudioFile<T>(hash: string): Promise<T> {
  const held = memory.get(hash);
  if (held !== undefined) {
    memory.delete(hash);
    memory.set(hash, held);
    return held as T;
  }
  const bytes = studioPack()?.read(hash) ?? Buffer.from(await storedCbbFile(hash), "base64");
  const value = decodeStudioFile<T>(bytes);
  memory.set(hash, value);
  const oldest = memory.keys().next();
  if (memory.size > MEMORY_LIMIT && !oldest.done) memory.delete(oldest.value);
  return value;
}
