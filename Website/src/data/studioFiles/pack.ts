import { closeSync, mkdirSync, openSync, readFileSync, readSync, renameSync, writeFileSync, writeSync } from "node:fs";
import { resolve } from "node:path";
import { parseStudioManifest, type EncodedFile, type StudioManifest } from "./format";

/**
 * The files a deploy carries with it: one data file with every studio file
 * back to back, and an index of where each one starts. A page then opens when
 * Storage is slow or down, and Storage only has to supply what changed since.
 */
export const STUDIO_PACK_DIR = ".studio-files";

interface PackIndex {
  manifest: StudioManifest;
  at: Record<string, [offset: number, length: number]>;
}

export interface StudioPack {
  manifest: StudioManifest;
  read: (hash: string) => Buffer | null;
}

/** Write the pack. The index goes last, so a stopped build leaves no half pack to read. */
export function writeStudioPack(dir: string, build: (sink: (file: EncodedFile) => void) => Omit<StudioManifest, "format">, format: number): { files: number; bytes: number } {
  mkdirSync(dir, { recursive: true });
  const at: PackIndex["at"] = {};
  let offset = 0;
  const out = openSync(resolve(dir, "files.bin"), "w");
  let manifest: StudioManifest;
  try {
    manifest = {
      format,
      ...build(({ hash, body }) => {
        if (at[hash]) return;
        writeSync(out, body);
        at[hash] = [offset, body.length];
        offset += body.length;
      }),
    };
  } finally {
    closeSync(out);
  }
  const index = resolve(dir, "index.json");
  writeFileSync(`${index}.part`, JSON.stringify({ manifest, at } satisfies PackIndex));
  renameSync(`${index}.part`, index);
  return { files: Object.keys(at).length, bytes: offset };
}

/** The pack in this folder, or null when there is none this build can read. */
export function openStudioPack(dir: string): StudioPack | null {
  try {
    const { manifest: raw, at } = JSON.parse(readFileSync(resolve(dir, "index.json"), "utf8")) as PackIndex;
    const manifest = parseStudioManifest(JSON.stringify(raw));
    if (!manifest) return null;
    const file = openSync(resolve(dir, "files.bin"), "r");
    return {
      manifest,
      read: (hash) => {
        const place = at[hash];
        if (!place) return null;
        const body = Buffer.alloc(place[1]);
        return readSync(file, body, 0, place[1], place[0]) === place[1] ? body : null;
      },
    };
  } catch {
    return null;
  }
}
