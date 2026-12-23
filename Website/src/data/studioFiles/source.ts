import { resolve } from "node:path";
import { cacheLife } from "next/cache";
import type { DataChecks } from "../dataChecks";
import { withTimeout } from "../nbaLoadPolicy";
import { supabaseReader } from "../supabaseClient";
import { decodeStudioFile, newerManifest, type StudioManifest, type StudioRevision } from "./format";
import { lookForManifest } from "./lookForManifest";
import { manifestDue } from "./manifestDue";
import { openStudioPack, STUDIO_PACK_DIR, type StudioPack } from "./pack";
import { downloadManifest, downloadRevision, downloadStudioFile } from "./storage";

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
      const signal = AbortSignal.timeout(MANIFEST_LIMIT_MS);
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
    const answered = await withTimeout(checkManifest(held < seen).then(() => true), held < seen ? BEHIND_WAIT_MS : MANIFEST_WAIT_MS);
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

/**
 * A file from Storage, kept in the cache every server shares. Its name is its
 * content, so it never goes stale. It is kept compressed, because that cache
 * limits how large one entry can be.
 */
async function storedFile(hash: string): Promise<string> {
  "use cache: remote";
  cacheLife("max");
  const client = supabaseReader();
  if (!client) throw new Error("Supabase is not set up.");
  const bytes = await withTimeout(downloadStudioFile(client, hash), FILE_WAIT_MS);
  if (!bytes) throw new Error(`Studio file ${hash} did not download.`);
  return Buffer.from(bytes).toString("base64");
}

export async function readStudioFile<T>(hash: string): Promise<T> {
  const held = memory.get(hash);
  if (held !== undefined) {
    memory.delete(hash);
    memory.set(hash, held);
    return held as T;
  }
  const bytes = studioPack()?.read(hash) ?? Buffer.from(await storedFile(hash), "base64");
  const value = decodeStudioFile<T>(bytes);
  memory.set(hash, value);
  const oldest = memory.keys().next();
  if (memory.size > MEMORY_LIMIT && !oldest.done) memory.delete(oldest.value);
  return value;
}
