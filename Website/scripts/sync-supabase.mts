/**
 * Write the NBA rows that changed since the last run into the Supabase
 * tables. The site does not read these tables, so a failed run changes
 * nothing on a page. The last copy written is kept beside the vendor files,
 * and a run that fails leaves it as it was. Exits with 3 when older nights
 * are left for the next run. College rows are copied the same way after NBA.
 *
 *   node --experimental-strip-types --import ./scripts/node-ts.mjs scripts/sync-supabase.mts
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { applyNbaSchema } from "../src/data/applyNbaSchema.ts";
import { balldontlieDir, cbbVendorDir } from "../src/data/dataPaths.ts";
import { packCbbSnapshot, unpackCbbSnapshot } from "../src/data/cbbSnapshot.ts";
import { packNbaSnapshot, unpackNbaSnapshot } from "../src/data/nbaSnapshot.ts";
import { readSavedCbbFromFiles } from "../src/data/savedCbbLoad.ts";
import { readSavedNbaFromFiles } from "../src/data/savedNba.ts";
import { syncSavedCbb } from "../src/data/syncCbb.ts";
import { syncSavedNba } from "../src/data/syncNba.ts";
import { tableChanges } from "../src/data/tableChanges.ts";
import { tableChangesCbb } from "../src/data/tableChangesCbb.ts";
import { supabaseWriter } from "../src/data/supabaseClient.ts";
import { readDatabaseUrl } from "../src/data/supabaseEnv.ts";
import { updaterHoldsLock } from "../src/data/updaterLock.ts";

const copyFile = resolve(balldontlieDir(), "table-sync.json.gz");
const cbbCopyFile = resolve(cbbVendorDir(), "table-sync.json.gz");

function lastCopy() {
  try {
    return unpackNbaSnapshot(readFileSync(copyFile));
  } catch {
    return null;
  }
}

function lastCbbCopy() {
  try {
    return unpackCbbSnapshot(readFileSync(cbbCopyFile));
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

const probe = await client.from("fixture").select("id").limit(1);
if (probe.error) {
  if (!tableMissing(probe.error) || !readDatabaseUrl()) throw new Error(probe.error.message);
  await applyNbaSchema();
}

const saved = readSavedNbaFromFiles();
const changes = tableChanges(lastCopy(), saved);
let nightsLeft = 0;
if (!changes) {
  console.log("Supabase tables are up to date.");
} else {
  const result = await syncSavedNba(client, saved, changes.changed);
  mkdirSync(dirname(copyFile), { recursive: true });
  writeFileSync(`${copyFile}.part`, packNbaSnapshot(result.seeded ? saved : changes.synced));
  renameSync(`${copyFile}.part`, copyFile);
  console.log(result.seeded ? "Seeded Supabase." : `Synced Supabase tables. ${changes.nightsLeft} nights left.`);
  nightsLeft = !result.seeded && changes.nightsLeft > 0 ? changes.nightsLeft : 0;
}

const cbb = readSavedCbbFromFiles();
if (cbb.teams.length > 0 && cbb.games.length > 0) {
  const cbbChanges = tableChangesCbb(lastCbbCopy(), cbb);
  if (!cbbChanges) {
    console.log("College tables are up to date.");
  } else {
    const result = await syncSavedCbb(client, cbb, cbbChanges.changed);
    mkdirSync(dirname(cbbCopyFile), { recursive: true });
    writeFileSync(`${cbbCopyFile}.part`, packCbbSnapshot(result.seeded ? cbb : cbbChanges.synced));
    renameSync(`${cbbCopyFile}.part`, cbbCopyFile);
    console.log(result.seeded ? "Seeded college tables." : `Synced college tables. ${cbbChanges.nightsLeft} nights left.`);
    if (!result.seeded && cbbChanges.nightsLeft > 0) nightsLeft = Math.max(nightsLeft, cbbChanges.nightsLeft);
  }
}

process.exit(nightsLeft > 0 ? 3 : 0);
