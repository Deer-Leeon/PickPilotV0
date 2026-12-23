/**
 * Build every Studio file from the saved JSON into `.studio-files/`, for the
 * deploy to carry. `npm run build` runs this first.
 *
 *   node --experimental-strip-types --import ./scripts/node-ts.mjs scripts/build-studio-files.mts
 */
import { resolve } from "node:path";
import { ensureSavedNbaFromFiles } from "../src/data/savedNba.ts";
import { collectSeason } from "../src/data/studioFiles/collect.ts";
import { STUDIO_FILES_FORMAT } from "../src/data/studioFiles/format.ts";
import { STUDIO_PACK_DIR, writeStudioPack } from "../src/data/studioFiles/pack.ts";

const started = Date.now();
const saved = ensureSavedNbaFromFiles();
const revision = Math.floor(Date.parse(saved.injuries.savedAt ?? "") / 1000) || 0;
const { files, bytes } = writeStudioPack(resolve(import.meta.dirname, "..", STUDIO_PACK_DIR), (sink) => ({ revision, files: collectSeason(sink) }), STUDIO_FILES_FORMAT);
console.log(`Built ${files} Studio files, ${(bytes / 1_048_576).toFixed(1)} MB, in ${((Date.now() - started) / 1000).toFixed(1)}s.`);
