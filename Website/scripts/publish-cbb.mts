/**
 * Publish the college snapshot the pages will read. Studio CBB pages stay
 * empty in this step; the snapshot is the same Storage copy NBA uses.
 *
 *   node --experimental-strip-types --import ./scripts/node-ts.mjs scripts/publish-cbb.mts
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { writeCbbSnapshot } from "../src/data/cbbSnapshot.ts";
import { cbbVendorDir } from "../src/data/dataPaths.ts";
import { readSavedCbbFromFiles } from "../src/data/savedCbbLoad.ts";
import { supabaseWriter } from "../src/data/supabaseClient.ts";
import { updaterHoldsLock } from "../src/data/updaterLock.ts";

const stateFile = resolve(cbbVendorDir(), "snapshot-publish.json");
const SNAPSHOT_EVERY_MS = 30 * 60_000;

function lastPublished(): number {
  try {
    const parsed = JSON.parse(readFileSync(stateFile, "utf8")) as { snapshotAt?: unknown };
    return typeof parsed.snapshotAt === "number" ? parsed.snapshotAt : 0;
  } catch {
    return 0;
  }
}

const client = supabaseWriter();
if (!client) process.exit(0);
if (!(await updaterHoldsLock(client, process.env.PICKPILOT_HOLDER ?? ""))) {
  console.log("This copy does not hold the updater lock.");
  process.exit(1);
}

const saved = readSavedCbbFromFiles();
if (saved.teams.length === 0 || saved.games.length === 0) {
  console.log("College save is not ready to publish.");
  process.exit(0);
}
const started = Date.now();
if (started - lastPublished() < SNAPSHOT_EVERY_MS && !process.argv.includes("--force")) process.exit(0);
const revision = Math.floor(started / 1000);
await writeCbbSnapshot(client, { ...saved, revision });
mkdirSync(dirname(stateFile), { recursive: true });
writeFileSync(`${stateFile}.part`, JSON.stringify({ snapshotAt: started, revision }));
renameSync(`${stateFile}.part`, stateFile);
console.log(`Published college revision ${revision}: ${saved.teams.length} teams, ${saved.games.length} games.`);
