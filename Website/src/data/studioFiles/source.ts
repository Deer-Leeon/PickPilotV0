import { resolve } from "node:path";
import { cacheLife } from "next/cache";
import { withTimeout } from "../nbaLoadPolicy";
import { supabaseReader } from "../supabaseClient";
import { decodeStudioFile, newerManifest, type StudioManifest } from "./format";
import { openStudioPack, STUDIO_PACK_DIR, type StudioPack } from "./pack";
import { downloadManifest, downloadStudioFile } from "./storage";

/** How long a manifest is used before Storage is asked again. */
const MANIFEST_FRESH_MS = 3_000;
/** A slow manifest must not hold a page. The last one stays, and the new one is kept when it lands. */
const MANIFEST_WAIT_MS = 800;
/** When a check is given up. The page that started it stays open until then. */
const MANIFEST_LIMIT_MS = 4_000;
/** How long pages go without asking a Storage that did not answer. */
const STORAGE_DOWN_MS = 15_000;
const FILE_WAIT_MS = 5_000;
/** Decoded files kept in this server's memory. */
const MEMORY_LIMIT = 60;

let pack: StudioPack | null | undefined;
let stored: StudioManifest | null = null;
let nextCheckAt = 0;
let checking: Promise<void> | null = null;
const memory = new Map<string, unknown>();

function studioPack(): StudioPack | null {
  if (pack === undefined) pack = openStudioPack(resolve(/* turbopackIgnore: true */ process.cwd(), STUDIO_PACK_DIR));
  return pack;
}

function checkManifest(): Promise<void> {
  checking ??= (async () => {
    const client = supabaseReader();
    if (!client) return;
    try {
      stored = newerManifest(stored, await downloadManifest(client, AbortSignal.timeout(MANIFEST_LIMIT_MS)));
      nextCheckAt = Date.now() + MANIFEST_FRESH_MS;
    } catch {
      // Storage did not answer. The last manifest, or the deploy's own, opens the page meanwhile.
      nextCheckAt = Date.now() + STORAGE_DOWN_MS;
    }
  })().finally(() => {
    checking = null;
  });
  return checking;
}

/** The files to read now, or null when neither Storage nor this deploy has any. */
export async function currentManifest(): Promise<StudioManifest | null> {
  if (Date.now() >= nextCheckAt) {
    const check = checkManifest();
    const answered = await withTimeout(check.then(() => true), MANIFEST_WAIT_MS);
    // It ran past its wait. It carries on, and the next pages do not wait for it.
    if (!answered) nextCheckAt = Date.now() + STORAGE_DOWN_MS;
  }
  return newerManifest(studioPack()?.manifest ?? null, stored);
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
