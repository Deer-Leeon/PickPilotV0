/**
 * Publish the college snapshot and the small Studio files the pages read.
 * Studio college pages open from `cbb-read/studio/`. The snapshot stays the
 * whole-save copy.
 *
 *   node --experimental-strip-types --import ./scripts/node-ts.mjs scripts/publish-cbb.mts
 *   node --experimental-strip-types --import ./scripts/node-ts.mjs scripts/publish-cbb.mts --checked
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { collectCbbShared } from "../src/data/cbbStudioFiles/collect.ts";
import { CBB_SNAPSHOT_BUCKET, writeCbbSnapshot } from "../src/data/cbbSnapshot.ts";
import { cbbVendorDir } from "../src/data/dataPaths.ts";
import { readChecks, type DataChecks } from "../src/data/dataChecks.ts";
import { readSavedCbbFromFiles } from "../src/data/savedCbbLoad.ts";
import { STUDIO_FILES_FORMAT, type EncodedFile, type StudioManifest } from "../src/data/studioFiles/format.ts";
import { downloadManifest, uploadManifest, uploadRevision, uploadStudioFile } from "../src/data/studioFiles/storage.ts";
import { supabaseWriter } from "../src/data/supabaseClient.ts";
import { updaterHoldsLock } from "../src/data/updaterLock.ts";

const stateFile = resolve(cbbVendorDir(), "snapshot-publish.json");
const checksFile = resolve(cbbVendorDir(), "checked.json");
const SNAPSHOT_EVERY_MS = 30 * 60_000;
function sameFiles(have: Record<string, string> | undefined, next: Record<string, string>): boolean {
  if (!have) return false;
  const keys = new Set([...Object.keys(have), ...Object.keys(next)]);
  return [...keys].every((key) => have[key] === next[key]);
}

interface PublishState {
  snapshotAt?: number;
  revision?: number;
  files?: Record<string, string>;
}

function readState(): PublishState {
  try {
    return JSON.parse(readFileSync(stateFile, "utf8")) as PublishState;
  } catch {
    return {};
  }
}

function readChecked(): DataChecks | null {
  try {
    return readChecks(JSON.parse(readFileSync(checksFile, "utf8")));
  } catch {
    return null;
  }
}

function saveState(state: PublishState): void {
  mkdirSync(dirname(stateFile), { recursive: true });
  writeFileSync(`${stateFile}.part`, JSON.stringify(state));
  renameSync(`${stateFile}.part`, stateFile);
}

const writer = supabaseWriter();
if (!writer) process.exit(0);
if (!(await updaterHoldsLock(writer, process.env.PICKPILOT_HOLDER ?? ""))) {
  console.log("This copy does not hold the updater lock.");
  process.exit(1);
}
const client = writer;

const saved = readSavedCbbFromFiles();
if (saved.teams.length === 0 || saved.games.length === 0) {
  console.log("College save is not ready to publish.");
  process.exit(0);
}

const started = Date.now();
const state = readState();
const checked = readChecked();

/** The revision named by the published college manifest. Check times go up with that number. */
async function publishedRevision(): Promise<number | null> {
  try {
    return (await downloadManifest(client, undefined, CBB_SNAPSHOT_BUCKET))?.revision ?? null;
  } catch {
    return null;
  }
}

if (process.argv.includes("--checked")) {
  const revision = await publishedRevision();
  if (!revision) process.exit(0);
  await uploadRevision(client, { format: STUDIO_FILES_FORMAT, revision, checked }, CBB_SNAPSHOT_BUCKET);
  if (state.revision !== revision) saveState({ ...state, revision });
  process.exit(0);
}

const built: EncodedFile[] = [];
const files = collectCbbShared(saved, (file) => built.push(file));
const unchanged = sameFiles(state.files, files);
const snapshotDue = started - (state.snapshotAt ?? 0) >= SNAPSHOT_EVERY_MS || process.argv.includes("--force");

if (unchanged && !snapshotDue) {
  const revision = await publishedRevision();
  if (revision) await uploadRevision(client, { format: STUDIO_FILES_FORMAT, revision, checked }, CBB_SNAPSHOT_BUCKET);
  if (revision && state.revision !== revision) saveState({ ...state, revision });
  process.exit(0);
}

const revision = Math.floor(started / 1000);
if (!unchanged) {
  for (const file of built) await uploadStudioFile(client, file, CBB_SNAPSHOT_BUCKET);
  const manifest: StudioManifest = { format: STUDIO_FILES_FORMAT, revision, files };
  await uploadManifest(client, manifest, CBB_SNAPSHOT_BUCKET);
  await uploadRevision(client, { format: STUDIO_FILES_FORMAT, revision, checked }, CBB_SNAPSHOT_BUCKET);
  console.log(`Published college Studio files at revision ${revision}.`);
}

const published = unchanged ? await publishedRevision() : revision;
const held = published ?? (unchanged ? (state.revision ?? revision) : revision);
if (unchanged && published) await uploadRevision(client, { format: STUDIO_FILES_FORMAT, revision: published, checked }, CBB_SNAPSHOT_BUCKET);
if (snapshotDue) {
  await writeCbbSnapshot(client, { ...saved, revision: held });
  console.log(`Published college revision ${held}: ${saved.teams.length} teams, ${saved.games.length} games.`);
}

saveState({
  snapshotAt: snapshotDue ? started : state.snapshotAt,
  revision: published ?? held,
  files,
});
