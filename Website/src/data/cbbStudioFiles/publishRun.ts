/**
 * Publish the college snapshot and the small Studio files the pages read.
 * The CLI and keep-current both call this. A check-time publish sends only
 * the revision, and does not load the college save.
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { collectCbbShared } from "./collect.ts";
import { cbbFilesToUpload, parseCbbPublishState, sameCbbFiles, type CbbPublishState } from "./publish.ts";
import { CBB_SNAPSHOT_BUCKET, writeCbbSnapshot } from "../cbbSnapshot.ts";
import { cbbVendorDir } from "../dataPaths.ts";
import { readChecks, type DataChecks } from "../dataChecks.ts";
import { readSavedCbbFromFiles } from "../savedCbbLoad.ts";
import { STUDIO_FILES_FORMAT, type EncodedFile, type StudioManifest } from "../studioFiles/format.ts";
import { downloadManifest, uploadManifest, uploadRevision, uploadStudioFile } from "../studioFiles/storage.ts";
import { supabaseWriter } from "../supabaseClient.ts";
import { updaterHoldsLock } from "../updaterLock.ts";

const stateFile = () => resolve(cbbVendorDir(), "snapshot-publish.json");
const checksFile = () => resolve(cbbVendorDir(), "checked.json");
const SNAPSHOT_EVERY_MS = 30 * 60_000;
/** Every upload also writes a row in the database, so a large backfill goes gently. */
const UPLOADS_AT_ONCE = 6;
const TRIES = 3;

export interface CbbPublishAsk {
  checked?: boolean;
  force?: boolean;
  holder?: string;
}

function readState(): CbbPublishState {
  try {
    return parseCbbPublishState(readFileSync(stateFile(), "utf8"));
  } catch {
    return parseCbbPublishState("");
  }
}

function readChecked(): DataChecks | null {
  try {
    return readChecks(JSON.parse(readFileSync(checksFile(), "utf8")));
  } catch {
    return null;
  }
}

function saveState(state: CbbPublishState): void {
  mkdirSync(dirname(stateFile()), { recursive: true });
  writeFileSync(`${stateFile()}.part`, JSON.stringify(state));
  renameSync(`${stateFile()}.part`, stateFile());
}

/** Storage can accept a request and never answer it, so every call has a limit. */
async function within<T>(ms: number, work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`No answer in ${ms / 1000}s.`)), ms);
  });
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
}

async function retry<T>(ms: number, work: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await within(ms, work());
    } catch (error) {
      if (attempt === TRIES) throw error;
    }
  }
}

/** 0 when the publish finished or there was nothing to send. 1 when it stopped. */
export async function publishCbbFiles(ask: CbbPublishAsk = {}): Promise<number> {
  const writer = supabaseWriter();
  if (!writer) return 0;
  if (!(await updaterHoldsLock(writer, ask.holder ?? process.env.PICKPILOT_HOLDER ?? ""))) {
    console.log("This copy does not hold the updater lock.");
    return 1;
  }
  const client = writer;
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

  if (ask.checked) {
    const revision = await publishedRevision();
    if (!revision) return 0;
    await retry(15_000, () => uploadRevision(client, { format: STUDIO_FILES_FORMAT, revision, checked }, CBB_SNAPSHOT_BUCKET));
    if (state.revision !== revision) saveState({ ...state, revision });
    return 0;
  }

  const saved = readSavedCbbFromFiles();
  if (saved.teams.length === 0 || saved.games.length === 0) {
    console.log("College save is not ready to publish.");
    return 0;
  }

  const built: EncodedFile[] = [];
  const files = collectCbbShared(saved, (file) => built.push(file));
  const builtIn = Date.now() - started;
  const unchanged = sameCbbFiles(state.files, files);
  const snapshotDue = started - (state.snapshotAt ?? 0) >= SNAPSHOT_EVERY_MS || Boolean(ask.force);

  if (unchanged && !snapshotDue) {
    const revision = await publishedRevision();
    if (revision) await retry(15_000, () => uploadRevision(client, { format: STUDIO_FILES_FORMAT, revision, checked }, CBB_SNAPSHOT_BUCKET));
    if (revision) saveState({ ...state, revision, files: state.files ?? files, uploaded: state.uploaded });
    return 0;
  }

  const uploaded = new Set(state.uploaded);
  const waiting = cbbFilesToUpload(built, uploaded);
  let writing = Promise.resolve();
  const keep = () => {
    const next = { ...state, uploaded: [...uploaded] };
    writing = writing.then(() => saveState(next));
    return writing;
  };

  try {
    const queue = [...waiting];
    const count = queue.length;
    await Promise.all(
      Array.from({ length: UPLOADS_AT_ONCE }, async () => {
        for (let file = queue.shift(); file; file = queue.shift()) {
          const next = file;
          try {
            await retry(15_000, () => uploadStudioFile(client, next, CBB_SNAPSHOT_BUCKET));
          } catch (error) {
            queue.length = 0;
            throw error;
          }
          uploaded.add(next.hash);
          await keep();
        }
      }),
    );
    await writing;

    let revision: number;
    if (!unchanged) {
      revision = Math.floor(started / 1000);
      const manifest: StudioManifest = { format: STUDIO_FILES_FORMAT, revision, files };
      await retry(15_000, () => uploadManifest(client, manifest, CBB_SNAPSHOT_BUCKET));
      await retry(15_000, () => uploadRevision(client, { format: STUDIO_FILES_FORMAT, revision, checked }, CBB_SNAPSHOT_BUCKET));
      console.log(`Published college Studio files at revision ${revision}: ${count} new files. Built in ${(builtIn / 1000).toFixed(1)}s, ${((Date.now() - started) / 1000).toFixed(1)}s in all.`);
    } else {
      const published = await publishedRevision();
      revision = published ?? state.revision ?? Math.floor(started / 1000);
      if (published) await retry(15_000, () => uploadRevision(client, { format: STUDIO_FILES_FORMAT, revision: published, checked }, CBB_SNAPSHOT_BUCKET));
    }

    // The site is up to date from here. The snapshot can fail without holding it back.
    let snapshotAt = state.snapshotAt;
    if (snapshotDue) {
      try {
        await within(120_000, writeCbbSnapshot(client, { ...saved, revision }));
        snapshotAt = started;
        console.log(`Published college revision ${revision}: ${saved.teams.length} teams, ${saved.games.length} games.`);
      } catch (error) {
        console.log(`College fallback save not written: ${(error as Error).message}`);
      }
    }

    saveState({
      snapshotAt,
      revision,
      files,
      uploaded: [...uploaded],
    });
    return 0;
  } catch (error) {
    await keep();
    console.log(`College publish stopped: ${(error as Error).message}. ${waiting.length} files were waiting.`);
    return 1;
  }
}
