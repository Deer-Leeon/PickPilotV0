/**
 * Copy the current NBA save onto this machine, then fetch the gallery's
 * play-by-play. The live updater fills every final; this Mac copy asks only
 * for the five mockup clubs. College copies the published snapshot and does
 * not call a vendor.
 *
 *   node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/download-current.mts
 */
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readCbbSnapshot } from "../Website/src/data/cbbSnapshot.ts";
import { readNbaSnapshot } from "../Website/src/data/nbaSnapshot.ts";
import { writeSavedCbbFiles } from "../Website/src/data/savedCbbFiles.ts";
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

const college = await readCbbSnapshot(client);
if (college && process.env.PICKPILOT_DATA) {
  writeSavedCbbFiles(college);
  console.log(`Wrote the saved college files, revision ${college.revision}.`);
} else if (college) {
  console.log("College snapshot is in Supabase. The repo seed stays as it is.");
} else {
  console.log("College snapshot is not published yet.");
}

const plays = spawnSync(
  process.execPath,
  ["--experimental-strip-types", "--import", "./Website/scripts/node-ts.mjs", resolve(root, "scripts/pull-plays.mts"), "--gallery"],
  {
    cwd: root,
    stdio: "inherit",
  },
);
process.exit(plays.status ?? 1);
