/**
 * Publish the files the pages read. The CLI and keep-current both call this.
 * Only the nights that changed are built again, only new files are uploaded,
 * and the manifest goes last, so a stopped run leaves the site on the previous save.
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { balldontlieDir } from "../dataPaths.ts";
import { readChecks, type DataChecks } from "../dataChecks.ts";
import { ensureBucket, writeNbaSnapshot } from "../nbaSnapshot.ts";
import { ensureSavedNbaFromFiles } from "../savedNba.ts";
import { readNbaPlayTapes, studioNights } from "./build.ts";
import { collectLive, collectNight, collectShared, collectTapes } from "./collect.ts";
import { STUDIO_FILES_FORMAT, type EncodedFile, type StudioManifest } from "./format.ts";
import { changedNights, dailyPassDue, expiredFiles, fullPassDue, mergeFiles, nbaPlaysDigest, NEW_STATE, nextRevision, parsePublishState, PUBLISH_BUILD, publishInputs, rebuildDue, snapshotDue, type PublishState } from "./publish.ts";
import { listStudioFiles, removeStudioFiles, uploadManifest, uploadRevision, uploadStudioFile } from "./storage.ts";
import { setDataRevision, supabaseWriter } from "../supabaseClient.ts";
import { updaterHoldsLock } from "../updaterLock.ts";

const stateFile = () => resolve(balldontlieDir(), "studio-publish.json");
const checksFile = () => resolve(balldontlieDir(), "checked.json");
/** Every upload also writes a row in the database, so a large backfill goes gently. */
const UPLOADS_AT_ONCE = 6;
const TRIES = 3;

export interface StudioPublishAsk {
  full?: boolean;
  daily?: boolean;
  rebuild?: boolean;
  live?: boolean;
  checked?: boolean;
  holder?: string;
}

function readState(): PublishState {
  try {
    return parsePublishState(readFileSync(stateFile(), "utf8"));
  } catch {
    return NEW_STATE;
  }
}

/** When keep-current last confirmed each price. Null when it has not run here. */
function readChecked(): DataChecks | null {
  try {
    return readChecks(JSON.parse(readFileSync(checksFile(), "utf8")));
  } catch {
    return null;
  }
}

function saveState(state: PublishState): void {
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
export async function publishStudioFiles(ask: StudioPublishAsk = {}): Promise<number> {
  const client = supabaseWriter();
  if (!client) return 0;
  if (!(await updaterHoldsLock(client, ask.holder ?? process.env.PICKPILOT_HOLDER ?? ""))) {
    console.log("This copy does not hold the updater lock.");
    return 1;
  }

  const started = Date.now();
  const state = readState();
  if (ask.daily && !dailyPassDue(state, started)) return 0;
  if (ask.rebuild && !rebuildDue(state)) return 0;
  if (ask.checked) {
    if (!state.manifest) return 0;
    const { revision } = state.manifest;
    await retry(15_000, () => uploadRevision(client, { format: STUDIO_FILES_FORMAT, revision, checked: readChecked() }));
    return 0;
  }
  const full = Boolean(ask.full || ask.daily || ask.rebuild);
  const live = Boolean(ask.live && state.manifest && state.inputs);

  // Read before the prices, so a time is never newer than the price it is about.
  const checked = readChecked();
  const saved = ensureSavedNbaFromFiles(live);
  const tapes = readNbaPlayTapes();
  const inputs = live && state.inputs ? { ...state.inputs, plays: nbaPlaysDigest(tapes) } : publishInputs(saved, tapes);
  const nights = studioNights();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(started);
  const due = live ? [] : full ? nights : changedNights(state.inputs, inputs, nights, today);
  const tapesChanged = full || !state.inputs || state.inputs.plays !== inputs.plays;

  const uploaded = new Set(state.uploaded);
  const reached = new Set<string>();
  const waiting = new Map<string, EncodedFile>();
  const sink = (file: EncodedFile) => {
    reached.add(file.hash);
    if (!uploaded.has(file.hash)) waiting.set(file.hash, file);
  };
  const built: Record<string, string> = live
    ? collectLive(sink, tapesChanged)
    : Object.assign(collectShared(sink), ...due.map((date) => collectNight(date, sink)), tapesChanged ? collectTapes(sink) : {});
  if (!tapesChanged || live) {
    for (const [key, hash] of Object.entries(state.manifest?.files ?? {})) {
      if (key.startsWith("game/") && !(key in built)) reached.add(hash);
    }
  }
  const files = mergeFiles(state.manifest?.files ?? {}, built, nights, live ? false : tapesChanged);
  const builtIn = Date.now() - started;

  /** What this run has finished, kept even when a later part fails. */
  let done: Partial<PublishState> = {};
  const keep = () => saveState({ ...state, uploaded: [...uploaded], ...done });

  try {
    if (waiting.size > 0 && uploaded.size === 0) await retry(15_000, () => ensureBucket(client));
    const queue = [...waiting.values()];
    const count = queue.length;
    await Promise.all(
      Array.from({ length: UPLOADS_AT_ONCE }, async () => {
        for (let file = queue.shift(); file; file = queue.shift()) {
          const next = file;
          try {
            await retry(15_000, () => uploadStudioFile(client, next));
          } catch (error) {
            queue.length = 0;
            throw error;
          }
          uploaded.add(next.hash);
          if (uploaded.size % 500 === 0) keep();
        }
      }),
    );

    const before = state.manifest?.files ?? {};
    const same = Object.keys(files).length === Object.keys(before).length && Object.entries(files).every(([key, hash]) => before[key] === hash);
    let manifest: StudioManifest | null = state.manifest;
    if (!same || !manifest) {
      const next: StudioManifest = { format: STUDIO_FILES_FORMAT, revision: nextRevision(state.manifest, Date.now()), files };
      await retry(15_000, () => uploadManifest(client, next));
      manifest = next;
    }
    done = { inputs: live && state.inputs ? { ...state.inputs, plays: inputs.plays } : inputs, manifest, ...(!live && (full || !state.inputs) ? { build: PUBLISH_BUILD } : {}) };
    keep();
    const { revision } = manifest;
    await retry(15_000, () => uploadRevision(client, { format: STUDIO_FILES_FORMAT, revision, checked }));
    console.log(`Published revision ${manifest.revision}: ${due.length} nights, ${count} new files${same ? ", nothing changed" : ""}. Built in ${(builtIn / 1000).toFixed(1)}s, ${((Date.now() - started) / 1000).toFixed(1)}s in all.`);

    // The site is up to date from here. What follows can fail without holding it back.
    if (!same) await within(5_000, setDataRevision(client, manifest.revision)).catch((error: Error) => console.log(`data_revision not written: ${error.message}`));
    if (!live && snapshotDue(state, started)) {
      await within(120_000, writeNbaSnapshot(client, { ...saved, revision: manifest.revision }))
        .then(() => {
          done = { ...done, snapshotAt: started };
          keep();
        })
        .catch((error: Error) => console.log(`Fallback save not written: ${error.message}`));
    }
    if (full) {
      // Every night is built and sent. Clearing old files can fail without asking for all of it again.
      done = { ...done, fullAt: started };
      keep();
      try {
        const stored = await retry(30_000, () => listStudioFiles(client));
        const unused = stored.filter((file) => !reached.has(file.hash)).map((file) => file.hash);
        const rested = fullPassDue(state, started);
        const expired = rested ? expiredFiles(state.unused, unused) : [];
        if (expired.length > 0) await removeStudioFiles(client, expired);
        for (const hash of expired) uploaded.delete(hash);
        done = { ...done, unused: rested ? unused : state.unused };
        keep();
        if (expired.length > 0) console.log(`Removed ${expired.length} unused files.`);
      } catch (error) {
        console.log(`Unused files kept: ${(error as Error).message}`);
      }
    }
    return 0;
  } catch (error) {
    keep();
    console.log(`Publish stopped: ${(error as Error).message}. ${waiting.size} files were waiting.`);
    return 1;
  }
}
