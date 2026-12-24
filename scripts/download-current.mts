/**
 * Copy the current NBA save onto this machine, then fetch the gallery's
 * play-by-play. Use it after the updater moves off this Mac, before tests or
 * a deploy. College stays a manual pull.
 *
 *   node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/download-current.mts
 */
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readNbaSnapshot } from "../Website/src/data/nbaSnapshot.ts";
import { writeSavedNbaFiles } from "../Website/src/data/savedFiles.ts";
import { supabaseWriter } from "../Website/src/data/supabaseClient.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const client = supabaseWriter();
if (!client) {
  console.error("Supabase keys are missing.");
  process.exit(1);
}
const saved = await readNbaSnapshot(client);
if (!saved) {
  console.error("The full save could not be read.");
  process.exit(1);
}
writeSavedNbaFiles(saved);
console.log(`Wrote the saved NBA files, revision ${saved.revision}.`);

const plays = spawnSync(process.execPath, ["--experimental-strip-types", resolve(root, "scripts/pull-plays.mts")], {
  cwd: root,
  stdio: "inherit",
});
process.exit(plays.status ?? 1);
