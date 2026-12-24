/**
 * Write the NBA rows that changed since the last run into the Supabase
 * tables. The site does not read these tables, so a failed run changes
 * nothing on a page. The last copy written is kept beside the vendor files,
 * and a run that fails leaves it as it was. Exits with 3 when older nights
 * are left for the next run.
 *
 *   node --experimental-strip-types --import ./scripts/node-ts.mjs scripts/sync-supabase.mts
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { applyNbaSchema } from "../src/data/applyNbaSchema.ts";
import { balldontlieDir } from "../src/data/dataPaths.ts";
import { packNbaSnapshot, unpackNbaSnapshot } from "../src/data/nbaSnapshot.ts";
import { readSavedNbaFromFiles } from "../src/data/savedNba.ts";
import { syncSavedNba } from "../src/data/syncNba.ts";
import { tableChanges } from "../src/data/tableChanges.ts";
import { supabaseWriter } from "../src/data/supabaseClient.ts";
import { readDatabaseUrl } from "../src/data/supabaseEnv.ts";
import { updaterHoldsLock } from "../src/data/updaterLock.ts";

const copyFile = resolve(balldontlieDir(), "table-sync.json.gz");

function lastCopy() {
  try {
    return unpackNbaSnapshot(readFileSync(copyFile));
  } catch {
    return null;
  }
}

/** True only when the table itself is missing. A database that times out is left alone. */
function tableMissing(error: { code?: string }): boolean {
  return error.code === "42P01" || error.code === "PGRST205";
}

const client = supabaseWriter();
if (!client) process.exit(0);
if (!(await updaterHoldsLock(client, process.env.PICKPILOT_HOLDER ?? ""))) {
  console.log("This copy does not hold the updater lock.");
  process.exit(1);
}
const saved = readSavedNbaFromFiles();
const changes = tableChanges(lastCopy(), saved);
if (!changes) {
  console.log("Supabase tables are up to date.");
  process.exit(0);
}
const probe = await client.from("fixture").select("id").limit(1);
if (probe.error) {
  if (!tableMissing(probe.error) || !readDatabaseUrl()) throw new Error(probe.error.message);
  await applyNbaSchema();
}
const result = await syncSavedNba(client, saved, changes.changed);
mkdirSync(dirname(copyFile), { recursive: true });
writeFileSync(`${copyFile}.part`, packNbaSnapshot(result.seeded ? saved : changes.synced));
renameSync(`${copyFile}.part`, copyFile);
console.log(result.seeded ? "Seeded Supabase." : `Synced Supabase tables. ${changes.nightsLeft} nights left.`);
process.exit(!result.seeded && changes.nightsLeft > 0 ? 3 : 0);
