/**
 * Keeps the saved NBA files current, using every request this key is allowed.
 * The response headers set the pace. A GOAT trial allows 5 a minute; the paid
 * plan allows 600, and this loop speeds up on its own when the header does.
 *
 * A game in progress is written as live, with the score and the clock. While a
 * game is live, scores and the live tapes go first and are published before
 * props. Pages that change
 * through the day are kept in vendor-samples/balldontlie/live.jsonl so a later
 * full pull does not put the old page back. When Supabase keys are in `.env`,
 * a change is published as the small files the pages read, and the tables get
 * the changed rows separately, at most every ten minutes.
 *
 *   node --experimental-strip-types scripts/keep-current.mts
 */
import { randomUUID } from "node:crypto";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, readFileSync, renameSync, writeFileSync, writeSync, mkdirSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { balldontlieDir, cbbDir, nbaDir, readSecret } from "../Website/src/data/dataPaths.ts";
import { cbbFilesReady } from "../Website/src/data/cbbPull.ts";
import { cbbFinalsMissingBox, cbbFinalsMissingTape, cbbHorizonDates, cbbOddsKey, collegeQuiet, collegeScoreEveryMs, dueCbbOddsDates, easternDay as cbbEasternDay } from "../Website/src/data/cbbKeep.ts";
import type { CbbRefreshKind } from "../Website/src/data/cbbKeep.ts";
import { readCbbSnapshot } from "../Website/src/data/cbbSnapshot.ts";
import { CBB_SAVE_FILES, writeSavedCbbFiles } from "../Website/src/data/savedCbbFiles.ts";
import { readSavedCbbFromFiles } from "../Website/src/data/savedCbbLoad.ts";
import { keepLivePage, LIVE_KEEP_DAYS } from "../Website/src/data/livePages.ts";
import { readNbaSnapshot } from "../Website/src/data/nbaSnapshot.ts";
import { writeSavedNbaFiles } from "../Website/src/data/savedFiles.ts";
import { supabaseWriter } from "../Website/src/data/supabaseClient.ts";
import { holdUpdaterLock, releaseUpdaterLock } from "../Website/src/data/updaterLock.ts";
import { advancedRows, fanduelLines, fanduelProps, shotZones, teamAverages, type SavedProp } from "../Website/src/data/fixtures/nba/realGoatFeeds.ts";
import { nextCursor, reduceGoat, scheduleGames, vendorTeamIds, type GoatPage, type SavedGameId } from "../Website/src/data/fixtures/nba/realGoat.ts";
import { savedStandingsFromResponse } from "../Website/src/data/fixtures/nba/realStandings.ts";
import { checkKey, dueChecks, espnScoreboardDates, fitChecks, liveOddsChecks, nbaLiveNow as nbaScheduleLive, nextOddsNight, openGameIds, publishEveryMs, unfilledOddsNights, unfinishedNights, type Check, type CheckTry } from "../Website/src/data/checkRota.ts";
import { mergePrices, pricedGame, propGame, startedGames } from "../Website/src/data/closingPrices.ts";
import { confirmGames, keepNights, NO_CHECKS, oldestCheck, readChecks, type DataChecks } from "../Website/src/data/dataChecks.ts";
import { nextPropGame, propChecks, type PropCheck } from "../Website/src/data/propRota.ts";
import { publishWait } from "../Website/src/data/studioFiles/publishWait.ts";
import { syncWait } from "../Website/src/data/syncWait.ts";
import { mergeNbaPlayTapes, nbaCheckpointKey, nbaTapeFromCheckpoint, nbaTapeHeld, nbaTapeKey, nbaTapeNeedsVendor, nbaTapesDue, type NbaPlayDue } from "../Website/src/data/nbaPlaysKeep.ts";
import {
  defaultNbaPlayGet,
  fetchNbaBalldontliePlays,
  fetchNbaEspnPlays,
  compactNbaPlayCheckpoint,
  fillNbaPlayTape,
  loadNbaPlayCheckpoint,
  readNbaPlayTapes,
  writeNbaPlayTapes,
} from "../Website/src/data/nbaPlaysPull.ts";
import { clubAbbr, type SavedPlayGame } from "../Website/src/data/fixtures/nba/realPlays.ts";
import type { RealScheduleRow } from "../Website/src/data/fixtures/nba/realSchedule.ts";

console.log = (...parts: unknown[]) => {
  writeSync(1, `${parts.map(String).join(" ")}\n`);
};

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fixtureDir = nbaDir();
const liveFile = resolve(balldontlieDir(), "live.jsonl");
/** When each price and the injury list were last confirmed. The publisher sends it with the revision. */
const checksFile = resolve(balldontlieDir(), "checked.json");
/** Off the data folder, so a restart on a new machine is not blocked by the old process number. */
const lockFile = resolve(tmpdir(), "pickpilot-keep-current.pid");
/** This process. Publishing and the table copy refuse to run unless the lock names it. */
const holder = randomUUID();
/** False while rehearsing: fetch and save, and publish nothing. */
const publishing = process.env.PICKPILOT_PUBLISH !== "0";
const STALL_MS = 10 * 60_000;
const SEASON = 2026;
const HORIZON_DAYS = 7;

const averageFeeds: readonly (readonly [string, string])[] = [
  ["general", "base"],
  ["general", "opponent"],
  ["general", "advanced"],
  ["shooting", "by_zone_base"],
  ["shooting", "by_zone_opponent"],
];

function readKey(): string {
  const key = readSecret("BALLDONTLIE_API_KEY");
  if (!key) throw new Error("BALLDONTLIE_API_KEY is missing");
  return key;
}

const key = readKey();
const sleep = (ms: number) => new Promise((resolvePromise) => setTimeout(resolvePromise, ms));

let remaining = 5;
let resetAt = 0;
let limit = 5;
/** False until a BallDontLie response names the allowance. ESPN live reads do not. */
let allowanceNoted = false;
/** Last successful request or finished round. Ten minutes without one stops the process. */
let progressedAt = Date.now();

function noteLimit(response: Response): void {
  const cap = Number(response.headers.get("x-ratelimit-limit"));
  const left = Number(response.headers.get("x-ratelimit-remaining"));
  const reset = Number(response.headers.get("x-ratelimit-reset"));
  if (Number.isFinite(cap) && cap > 0) limit = cap;
  if (Number.isFinite(left)) {
    remaining = left;
    allowanceNoted = true;
  }
  if (Number.isFinite(reset) && reset > 0) resetAt = reset < 1e12 ? reset * 1000 : reset;
}

async function call(url: string): Promise<unknown | null> {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    if (remaining <= 0 && resetAt > Date.now()) await sleep(resetAt - Date.now() + 250);
    const response = await fetch(url, { headers: { Authorization: key }, signal: AbortSignal.timeout(60_000) });
    noteLimit(response);
    if (response.status === 429) {
      remaining = 0;
      if (resetAt <= Date.now()) resetAt = Date.now() + 60_000;
      continue;
    }
    if (response.status >= 500 && attempt < 5) continue;
    if (!response.ok) {
      console.log(`${response.status} ${new URL(url).pathname}`);
      return null;
    }
    progressedAt = Date.now();
    return response.json();
  }
  return null;
}

/** Same allowance as `call`, with the status kept so a closed plays key can fall back to ESPN. */
async function callPlays(url: string): Promise<{ status: number; body: unknown }> {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    if (remaining <= 0 && resetAt > Date.now()) await sleep(resetAt - Date.now() + 250);
    const response = await fetch(url, { headers: { Authorization: key }, signal: AbortSignal.timeout(60_000) });
    noteLimit(response);
    if (response.status === 429) {
      remaining = 0;
      if (resetAt <= Date.now()) resetAt = Date.now() + 60_000;
      continue;
    }
    if (response.status >= 500 && attempt < 5) continue;
    const text = await response.text();
    let body: unknown = null;
    try {
      body = JSON.parse(text) as unknown;
    } catch {
      body = null;
    }
    if (response.ok) progressedAt = Date.now();
    else console.log(`${response.status} ${new URL(url).pathname}`);
    return { status: response.status, body };
  }
  return { status: 0, body: null };
}

function easternDay(offsetDays: number): string {
  const now = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(now);
}

function easternHour(): number {
  const hour = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", hourCycle: "h23" }).format(new Date());
  return Number(hour);
}

function readJson<T>(name: string): T {
  return JSON.parse(readFileSync(resolve(fixtureDir, name), "utf8")) as T;
}

/** A publish at the start picks up whatever changed while this was stopped. */
let nbaDirty = true;

function writeIfChanged(name: string, value: unknown): boolean {
  const path = resolve(fixtureDir, name);
  const next = `${JSON.stringify(value)}\n`;
  try {
    if (readFileSync(path, "utf8") === next) return false;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  // Moved into place whole, because the table sync can be reading it.
  writeFileSync(`${path}.part`, next);
  renameSync(`${path}.part`, path);
  nbaDirty = true;
  tablesBehind = true;
  return true;
}

const scriptArgs = ["--no-warnings", "--experimental-strip-types", "--import", "./scripts/node-ts.mjs"];
const websiteDir = resolve(root, "Website");

let tableSync: ChildProcess | null = null;
let tablesBehind = true;
let syncFailures = 0;
let syncedAt = 0;

/** Copy the changed rows into the tables. One run at a time, and further apart each time one fails. */
function startTableSync(): void {
  if (!publishing || !tablesBehind || tableSync || Date.now() - syncedAt < syncWait(syncFailures)) return;
  tablesBehind = false;
  syncedAt = Date.now();
  tableSync = spawn(process.execPath, [...scriptArgs, "./scripts/sync-supabase.mts"], { cwd: websiteDir, stdio: "inherit", timeout: 25 * 60_000, env: { ...process.env, PICKPILOT_HOLDER: holder } });
  tableSync.on("exit", (code) => {
    tableSync = null;
    // 3 means it worked and has older nights left to write.
    if (code === 3) tablesBehind = true;
    if (code === 0 || code === 3) {
      syncFailures = 0;
      return;
    }
    tablesBehind = true;
    syncFailures += 1;
    console.log(`Supabase sync exited ${code ?? "missing"}. Next try in ${syncWait(syncFailures) / 60_000} minutes.`);
  });
}

function loadChecks(): DataChecks {
  try {
    return readChecks(JSON.parse(readFileSync(checksFile, "utf8"))) ?? NO_CHECKS;
  } catch {
    return NO_CHECKS;
  }
}

let checks = loadChecks();
let checksSent: DataChecks | null = null;
let checksSentAt = 0;

function saveChecks(next: DataChecks): void {
  const today = easternDay(0);
  const later = scheduledHorizonDates().find((date) => date > today);
  checks = keepNights(next, [today, ...(later ? [later] : [])]);
  writeFileSync(`${checksFile}.part`, JSON.stringify(checks));
  renameSync(`${checksFile}.part`, checksFile);
}

function confirmPrices(date: string, ids: Iterable<string>, kind: "odds" | "props"): void {
  saveChecks(confirmGames(checks, date, ids, kind, Math.floor(Date.now() / 1000)));
}

/** How old tonight's oldest price of this kind is, for the log. */
function oldestNote(kind: "odds" | "props"): string {
  const today = easternDay(0);
  const oldest = oldestCheck(checks, today, openGameIds(readJson<ScheduleRow[]>("real-schedule.json"), today, Date.now()), kind);
  return oldest === null ? "" : ` Oldest tonight ${((Date.now() / 1000 - oldest) / 60).toFixed(1)} minutes.`;
}

let publishFailures = 0;
let publishedAt = 0;

function runPublish(extra: string[], timeout: number): boolean {
  publishedAt = Date.now();
  const result = spawnSync(process.execPath, [...scriptArgs, "./scripts/publish-studio-files.mts", ...extra], { cwd: websiteDir, stdio: "inherit", timeout, env: { ...process.env, PICKPILOT_HOLDER: holder } });
  publishFailures = result.status === 0 ? 0 : publishFailures + 1;
  if (publishFailures > 0) console.log(`Publish exited ${result.status ?? "missing"}. Next try in ${publishWait(publishFailures) / 1000} seconds.`);
  return result.status === 0;
}

function nbaLiveNow(): boolean {
  return nbaScheduleLive(readJson<ScheduleRow[]>("real-schedule.json"), easternDay(0), easternDay(-1));
}

/** Publish what changed. A failed run keeps its place, and the files stay marked as changed. */
function publishNba(): void {
  if (!publishing || !nbaDirty || Date.now() - publishedAt < Math.max(publishEveryMs(nbaLiveNow()), publishWait(publishFailures))) return;
  nbaDirty = !runPublish(nbaLiveNow() ? ["--live"] : [], 5 * 60_000);
  checksSent = checks;
  checksSentAt = Date.now();
}

/**
 * Send only the check times, once a minute, when nothing else went up. Never
 * while a change waits to be published: the pages still show the old price then.
 */
function publishChecks(): void {
  if (!publishing || nbaDirty || checks === checksSent || Date.now() - checksSentAt < 55_000) return;
  checksSentAt = Date.now();
  const result = spawnSync(process.execPath, [...scriptArgs, "./scripts/publish-studio-files.mts", "--checked"], { cwd: websiteDir, stdio: "inherit", timeout: 60_000, env: { ...process.env, PICKPILOT_HOLDER: holder } });
  if (result.status === 0) checksSent = checks;
  else console.log(`Check times not sent (${result.status ?? "missing"}).`);
}

let dailyAt = 0;

/** Build every night again, once a day. The publisher knows when the last one was. */
function publishDaily(): void {
  if (!publishing || Date.now() - dailyAt < 60 * 60_000) return;
  dailyAt = Date.now();
  runPublish(["--daily"], 20 * 60_000);
}

const live = new Map<string, GoatPage>();

function loadLive(): void {
  mkdirSync(dirname(liveFile), { recursive: true });
  try {
    for (const line of readFileSync(liveFile, "utf8").split("\n")) {
      if (!line) continue;
      const page = JSON.parse(line) as GoatPage;
      live.set(page.key, page);
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

function saveLive(): void {
  mkdirSync(dirname(liveFile), { recursive: true });
  const lines = [...live.values()].map((page) => JSON.stringify(page));
  writeFileSync(`${liveFile}.part`, lines.length > 0 ? `${lines.join("\n")}\n` : "");
  renameSync(`${liveFile}.part`, liveFile);
}

let liveDirty = false;

function remember(page: GoatPage): void {
  live.set(page.key, page);
  liveDirty = true;
}

/** Drop pages older than the window, then write the file once. */
function flushLive(): void {
  if (!liveDirty) return;
  const oldest = easternDay(-LIVE_KEEP_DAYS);
  const dates = new Map(readJson<SavedGameId[]>("real-game-ids.json").map((game) => [game.vendorId, game.date]));
  for (const key of [...live.keys()]) {
    if (!keepLivePage(key, oldest, (id) => dates.get(id) ?? null, (id) => !preTip.has(id))) live.delete(key);
  }
  saveLive();
  liveDirty = false;
}

interface Walked {
  pages: GoatPage[];
  /** False when it stopped before the last page. */
  complete: boolean;
}

async function walk(kind: GoatPage["kind"], urlFor: (cursor?: number) => string, keyFor: (cursor?: number) => string): Promise<Walked> {
  const pages: GoatPage[] = [];
  let cursor: number | undefined;
  for (let guard = 0; guard < 20; guard += 1) {
    const body = await call(urlFor(cursor));
    if (body === null) return { pages, complete: false };
    const page = { key: keyFor(cursor), kind, body };
    remember(page);
    pages.push(page);
    const next = nextCursor(body);
    if (!next) return { pages, complete: true };
    cursor = next;
  }
  return { pages, complete: false };
}

function gamesUrl(date: string, cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/games");
  url.searchParams.append("dates[]", date);
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

function boxUrl(date: string): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/box_scores");
  url.searchParams.set("date", date);
  return url.toString();
}

function lineupsUrl(id: number, cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/lineups");
  url.searchParams.append("game_ids[]", String(id));
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

function oddsUrl(date: string, cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/v2/odds");
  url.searchParams.append("dates[]", date);
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

function propsUrl(vendorId: number, opening: boolean): string {
  const url = new URL(opening ? "https://api.balldontlie.io/nba/v2/odds/player_props/opening" : "https://api.balldontlie.io/v2/odds/player_props");
  url.searchParams.set("game_id", String(vendorId));
  url.searchParams.append("vendors[]", "fanduel");
  return url.toString();
}

function projectedUrl(date: string, cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/projected_lineups");
  url.searchParams.append("dates[]", date);
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

function projectedSeasonUrl(cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/projected_lineups");
  url.searchParams.append("seasons[]", String(SEASON));
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

function injuriesUrl(cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/player_injuries");
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

function averagesUrl(category: string, type: string): string {
  const url = new URL(`https://api.balldontlie.io/nba/v1/team_season_averages/${category}`);
  url.searchParams.set("season", String(SEASON));
  url.searchParams.set("season_type", "regular");
  url.searchParams.set("type", type);
  url.searchParams.set("per_page", "100");
  return url.toString();
}

interface ScheduleRow {
  date: string;
  startsAt: string;
  status?: "final" | "live" | "scheduled" | "postponed";
  away: string;
  home: string;
  awayScore?: number | null;
  homeScore?: number | null;
  season?: number;
  period?: number;
  clock?: string;
  gameStatus?: string;
  clockAt?: string;
}

function applySchedule(dates: readonly string[]): void {
  const pages = [...live.values()].filter((page) => page.kind === "games" && dates.some((date) => page.key.includes(date)));
  const incoming = scheduleGames(pages, SEASON);
  if (incoming.length === 0) return;
  const existing = readJson<ScheduleRow[]>("real-schedule.json");
  const byKey = new Map(incoming.map((row) => [`${row.date}|${row.away}|${row.home}`, row]));
  let changed = 0;
  const next = existing.map((row) => {
    const fresh = byKey.get(`${row.date}|${row.away}|${row.home}`);
    if (!fresh || (row.season ?? SEASON) !== SEASON) return row;
    const clockChanged = (row.period ?? null) !== (fresh.period ?? null) || (row.clock ?? null) !== (fresh.clock ?? null) || (row.gameStatus ?? null) !== (fresh.gameStatus ?? null);
    if (row.startsAt === fresh.startsAt && row.status === fresh.status && (row.awayScore ?? null) === fresh.awayScore && (row.homeScore ?? null) === fresh.homeScore && !clockChanged) return row;
    changed += 1;
    const next = { ...row, startsAt: fresh.startsAt, status: fresh.status, awayScore: fresh.awayScore, homeScore: fresh.homeScore };
    if (fresh.status === "live" && fresh.clock) {
      next.period = fresh.period;
      next.clock = fresh.clock;
      next.gameStatus = fresh.gameStatus;
      next.clockAt = clockChanged || !row.clockAt ? new Date().toISOString() : row.clockAt;
    } else {
      delete next.period;
      delete next.clock;
      delete next.gameStatus;
      delete next.clockAt;
    }
    return next;
  });
  if (changed === 0) return;
  writeIfChanged("real-schedule.json", next);
  console.log(`Schedule updated ${changed}.`);
}

function applyIds(pages: readonly GoatPage[]): SavedGameId[] {
  const fresh = reduceGoat(pages, null).ids;
  if (fresh.length === 0) return readJson<SavedGameId[]>("real-game-ids.json");
  const existing = readJson<SavedGameId[]>("real-game-ids.json");
  const byId = new Map(fresh.map((game) => [game.vendorId, game]));
  const next = existing.map((game) => {
    const update = byId.get(game.vendorId);
    return update ? { ...game, state: update.state, date: update.date } : game;
  });
  writeIfChanged("real-game-ids.json", next);
  return next;
}

function applyBox(date: string, pages: readonly GoatPage[]): void {
  const fresh = reduceGoat(pages, null).playerGames.filter((row) => row.date === date);
  if (fresh.length === 0) return;
  const existing = readJson<{ date: string }[]>("real-player-games.json");
  writeIfChanged("real-player-games.json", [...existing.filter((row) => row.date !== date), ...fresh]);
  console.log(`Box ${date} ${fresh.length} rows.`);
}

function applyLineups(date: string, pages: readonly GoatPage[]): void {
  const fresh = reduceGoat(pages, null).lineups.filter((row) => row.date === date);
  if (fresh.length === 0) return;
  const existing = readJson<{ date: string; away: string; home: string; source: string }[]>("real-lineups.json");
  const byGame = new Map(fresh.map((row) => [`${row.date}|${row.away}|${row.home}`, row]));
  const seen = new Set<string>();
  const next = existing.flatMap((row) => {
    const key = `${row.date}|${row.away}|${row.home}`;
    const update = byGame.get(key);
    if (!update) return [row];
    seen.add(key);
    if (row.source === "actual" && update.source !== "actual") return [row];
    return [update];
  });
  writeIfChanged("real-lineups.json", [...next, ...fresh.filter((row) => !seen.has(`${row.date}|${row.away}|${row.home}`))]);
}

/** Saves the prices of games that have not started, and returns which those are. A started game keeps its last price before tip. */
function applyLines(date: string, pages: readonly GoatPage[], ids: readonly SavedGameId[]): string[] {
  const open = openGameIds(readJson<ScheduleRow[]>("real-schedule.json"), date, Date.now());
  const fresh = fanduelLines(pages, ids).filter((row) => row.date === date && open.has(row.id));
  if (fresh.length === 0) return [];
  const existing = readJson<{ date: string; id: string }[]>("real-bdl-lines.json");
  const keys = new Set(fresh.map((row) => `${row.date}|${row.id}`));
  writeIfChanged("real-bdl-lines.json", [...existing.filter((row) => !keys.has(`${row.date}|${row.id}`)), ...fresh]);
  return fresh.map((row) => row.id);
}

/** True once the game is under way, over, or past its tip time. */
function hasStarted(game: SavedGameId): boolean {
  return startedGames(readJson<ScheduleRow[]>("real-schedule.json"), Date.now()).has(pricedGame(game.date, game.away, game.home));
}

/** Saves a game's props. A started game keeps its last prices before tip. */
function applyProps(pages: readonly GoatPage[], ids: readonly SavedGameId[]): number {
  const fresh = fanduelProps(pages, ids);
  if (fresh.length === 0) return 0;
  const started = startedGames(readJson<ScheduleRow[]>("real-schedule.json"), Date.now());
  writeIfChanged("real-props.json", mergePrices(readJson<SavedProp[]>("real-props.json"), fresh, propGame, started));
  return fresh.length;
}

let oddsCursor = 0;
let propTurn = 0;
const propsChecked = new Map<number, PropCheck>();
/** Games with a price from before tip saved. Their opening line is not needed. Filled after the save is on disk. */
let preTip = new Set<number>();

function loadPreTip(): void {
  preTip = new Set(readJson<SavedProp[]>("real-props.json").flatMap((prop) => (prop.live ? [prop.vendorGameId] : [])));
}
/** The last try at each past night with a game not saved as over. */
const nightTries = new Map<string, number>();
let tailCursor = 0;
/** The last try at tonight's odds, the next night's and the injury list. */
const tries = new Map<string, CheckTry>();
let standingsFinals = -1;
let standingsAt = 0;
let averagesFor = "";
let projectedCursor = 0;
let projectedSeasonAt = 0;

function finalsToday(): number {
  return readJson<ScheduleRow[]>("real-schedule.json").filter((row) => (row.season ?? SEASON) === SEASON && row.date === easternDay(0) && row.status === "final").length;
}

function started(date: string): boolean {
  return [...live.values()].some((page) => page.kind === "games" && page.key.includes(date) && scheduleGames([page], SEASON).some((row) => row.status === "live" || row.status === "final"));
}

function inProgress(date: string): SavedGameId[] {
  const pages = [...live.values()].filter((page) => page.kind === "games" && page.key.includes(date));
  return reduceGoat(pages, null).ids.filter((game) => game.state === "in_progress");
}

function quiet(): boolean {
  const today = easternDay(0);
  if (inProgress(today).length > 0) return false;
  const rows = readJson<ScheduleRow[]>("real-schedule.json").filter((row) => row.date === today && (row.season ?? SEASON) === SEASON);
  const nextTip = rows
    .filter((row) => row.status === "scheduled")
    .map((row) => Date.parse(row.startsAt))
    .filter((time) => Number.isFinite(time) && time > Date.now())
    .sort((a, b) => a - b)[0];
  if (nextTip !== undefined && nextTip - Date.now() < 2 * 60 * 60_000) return false;
  const lastTip = rows.map((row) => Date.parse(row.startsAt)).filter(Number.isFinite).sort((a, b) => b - a)[0];
  return lastTip === undefined || Date.now() - lastTip > 3 * 60 * 60_000;
}

async function refreshGames(date: string): Promise<void> {
  const { pages } = await walk("games", (cursor) => gamesUrl(date, cursor), (cursor) => `games:live:${date}:${cursor ?? 0}`);
  if (pages.length === 0) return;
  applySchedule([date]);
  applyIds(pages);
  console.log(`Games ${date}.`);
}

function espnRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function espnScore(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
}

/**
 * ESPN's public scoreboard has the live clock and score without spending the
 * BallDontLie allowance. Railway reads the web host, because the site host
 * refuses it.
 */
async function refreshEspnLive(date: string): Promise<void> {
  const day = date.replaceAll("-", "");
  let body: unknown = null;
  for (const host of ["https://site.web.api.espn.com/apis/site/v2/sports/basketball/nba", "https://site.api.espn.com/apis/site/v2/sports/basketball/nba"]) {
    const result = await defaultNbaPlayGet(`${host}/scoreboard?dates=${day}`);
    if (result.status === 200 && result.body) {
      body = result.body;
      break;
    }
  }
  const events = Array.isArray(espnRecord(body)?.events) ? (espnRecord(body)!.events as unknown[]) : [];
  if (events.length === 0) return;
  const live = new Map<string, { state: "in" | "post"; period: number; clock: string; status: string; awayScore: number; homeScore: number }>();
  for (const event of events) {
    const row = espnRecord(event);
    const competition = espnRecord(Array.isArray(row?.competitions) ? row.competitions[0] : null);
    const status = espnRecord(competition?.status) ?? espnRecord(row?.status);
    const state = espnRecord(status?.type)?.state;
    if (state !== "in" && state !== "post") continue;
    const competitors = Array.isArray(competition?.competitors) ? competition.competitors : [];
    const side = (homeAway: string) => competitors.map(espnRecord).find((entry) => entry?.homeAway === homeAway);
    const away = side("away");
    const home = side("home");
    const awayAbbr = typeof espnRecord(away?.team)?.abbreviation === "string" ? clubAbbr(String(espnRecord(away?.team)?.abbreviation)) : "";
    const homeAbbr = typeof espnRecord(home?.team)?.abbreviation === "string" ? clubAbbr(String(espnRecord(home?.team)?.abbreviation)) : "";
    const period = typeof status?.period === "number" ? status.period : null;
    const clock = typeof status?.displayClock === "string" ? status.displayClock.trim() : "";
    const gameStatus = typeof espnRecord(status?.type)?.detail === "string" ? String(espnRecord(status?.type)?.detail) : "";
    const awayScore = espnScore(away?.score);
    const homeScore = espnScore(home?.score);
    if (!awayAbbr || !homeAbbr || awayScore === null || homeScore === null) continue;
    if (typeof row?.id === "string" || typeof row?.id === "number") espnEventIds.set(`${date}|${awayAbbr}|${homeAbbr}`, String(row.id));
    if (state === "in" && (period === null || period < 1 || !clock)) continue;
    live.set(`${awayAbbr}|${homeAbbr}`, { state, period: period ?? 0, clock, status: gameStatus, awayScore, homeScore });
  }
  if (live.size === 0) return;
  const existing = readJson<ScheduleRow[]>("real-schedule.json");
  let changed = 0;
  const next = existing.map((row) => {
    if (row.date !== date || (row.season ?? SEASON) !== SEASON) return row;
    const fresh = live.get(`${row.away}|${row.home}`);
    if (!fresh) return row;
    if (fresh.state === "post") {
      if (row.status === "final" && (row.awayScore ?? null) === fresh.awayScore && (row.homeScore ?? null) === fresh.homeScore) return row;
      changed += 1;
      const done = { ...row, status: "final" as const, awayScore: fresh.awayScore, homeScore: fresh.homeScore };
      delete done.period;
      delete done.clock;
      delete done.gameStatus;
      delete done.clockAt;
      return done;
    }
    const clockChanged = (row.period ?? null) !== fresh.period || (row.clock ?? null) !== fresh.clock || (row.gameStatus ?? null) !== fresh.status;
    const scoreChanged = (row.awayScore ?? null) !== fresh.awayScore || (row.homeScore ?? null) !== fresh.homeScore || row.status !== "live";
    if (!clockChanged && !scoreChanged) return row;
    changed += 1;
    return {
      ...row,
      status: "live" as const,
      awayScore: fresh.awayScore,
      homeScore: fresh.homeScore,
      period: fresh.period,
      clock: fresh.clock,
      gameStatus: fresh.status,
      clockAt: clockChanged || !row.clockAt ? new Date().toISOString() : row.clockAt,
    };
  });
  if (changed === 0) return;
  writeIfChanged("real-schedule.json", next);
  nbaDirty = true;
  console.log(`ESPN live ${changed}.`);
}

/** Today, then every unfinished night of the last week. A leftover live row is closed when ESPN says the game is over. */
async function refreshEspnScoreboards(today: string): Promise<void> {
  const unfinished = unfinishedNights(readJson<ScheduleRow[]>("real-schedule.json"), today, Date.now(), new Map());
  for (const date of espnScoreboardDates(today, unfinished)) await refreshEspnLive(date);
}

async function refreshBox(date: string): Promise<void> {
  const body = await call(boxUrl(date));
  if (body === null) return;
  const page: GoatPage = { key: `box:${date}`, kind: "box", body };
  remember(page);
  const games = [...live.values()].filter((entry) => entry.kind === "games" && entry.key.includes(date));
  applyBox(date, [...games, page]);
}

/** Scores, then box scores, so the box of a game that just ended is read after it ended. */
async function refreshNight(date: string): Promise<void> {
  nightTries.set(date, Date.now());
  await refreshGames(date);
  await refreshBox(date);
}

async function refreshLineups(game: SavedGameId): Promise<void> {
  const { pages } = await walk("lineups", (cursor) => lineupsUrl(game.vendorId, cursor), (cursor) => `lineups:refresh:${game.vendorId}:${cursor ?? 0}`);
  const games = [...live.values()].filter((entry) => entry.kind === "games" && entry.key.includes(game.date));
  applyLineups(game.date, [...games, ...pages]);
}

/** False when the provider did not give the whole list, which then changes nothing. */
async function refreshOdds(date: string): Promise<boolean> {
  const { pages, complete } = await walk("odds", (cursor) => oddsUrl(date, cursor), (cursor) => `odds:live:${date}:${cursor ?? 0}`);
  if (!complete) return false;
  const confirmed = applyLines(date, pages, readJson<SavedGameId[]>("real-game-ids.json"));
  if (confirmed.length > 0) confirmPrices(date, confirmed, "odds");
  return true;
}

/** Odds for games that have not tipped. Live score and tape have already gone first. */
async function refreshLiveOdds(today: string): Promise<void> {
  const liveTrial = limit < 60;
  const canAsk = () => !allowanceNoted || (remaining >= 2 && !(liveTrial && remaining <= 2));
  const projectedDates = scheduledHorizonDates();
  const nextNight = projectedDates.find((date) => date > today) ?? null;
  const laterNights = projectedDates.filter((date) => nextNight !== null && date > nextNight);
  const tonight = openGameIds(readJson<ScheduleRow[]>("real-schedule.json"), today, Date.now()).size > 0 ? today : null;
  for (const check of liveOddsChecks({ now: Date.now(), limit, tonight, nextNight, tries })) {
    if (!canAsk()) break;
    await runCheck(check);
  }
  const oddsDate = laterOddsNight(laterNights);
  if (oddsDate && canAsk()) {
    await refreshOdds(oddsDate);
    oddsCursor += 1;
  }
}

/** Later horizon night whose open games still lack both moneylines, otherwise the usual cycle. */
function laterOddsNight(laterNights: readonly string[]): string | null {
  const unfilled = unfilledOddsNights(
    readJson<ScheduleRow[]>("real-schedule.json"),
    readJson<{ date: string; id: string; moneyline?: { away?: { price?: number }; home?: { price?: number } } }[]>("real-lines.json"),
    readJson<{ date: string; id: string; moneyline?: { away?: { price?: number }; home?: { price?: number } } }[]>("real-bdl-lines.json"),
    laterNights,
    Date.now(),
  );
  return nextOddsNight(laterNights, unfilled, oddsCursor);
}

/** One check of tonight's odds, the next night's or the injury list. */
async function runCheck(check: Check): Promise<void> {
  const before = oldestNote("odds");
  const ok = check.kind === "odds" ? await refreshOdds(check.date) : await refreshInjuries();
  tries.set(checkKey(check), { at: Date.now(), ok });
  if (check.kind === "odds") console.log(`Odds ${check.date}${ok ? "" : " no full answer"}.${check.date === easternDay(0) ? before : ""}`);
}

/** Check the props that are due next. Picked when its turn comes, so two in one round are two games. */
async function refreshNextProp(): Promise<void> {
  const games = upcomingProps();
  const today = easternDay(0);
  const opened = new Set(games.filter((game) => preTip.has(game.vendorId) || live.has(`props:opening:${game.vendorId}`)).map((game) => game.vendorId));
  const game = nextPropGame(games, { today, now: Date.now(), checks: propsChecked, opened, turn: propTurn });
  if (!game) return;
  propTurn += 1;
  const found = await refreshProp(game);
  if (found && game.state === "scheduled" && !hasStarted(game)) confirmPrices(game.date, [`${game.away}-${game.home}`.toLowerCase()], "props");
  propsChecked.set(game.vendorId, { at: Date.now(), empty: found === 0 });
  console.log(`Props ${game.date} ${game.away}@${game.home} ${found ?? "no answer"}.${oldestNote("props")}`);
}

/** How many props the game has. Null when the provider did not answer, or answered after tip with what is by then an in-play price. */
async function refreshProp(game: SavedGameId): Promise<number | null> {
  const opening = game.state === "final" || game.state === "in_progress";
  const body = await call(propsUrl(game.vendorId, opening));
  if (body === null || (!opening && hasStarted(game))) return null;
  const page: GoatPage = { key: `props:${opening ? "opening" : "live"}:${game.vendorId}`, kind: "props", body };
  remember(page);
  const found = applyProps([page], readJson<SavedGameId[]>("real-game-ids.json"));
  if (!opening && found > 0) preTip.add(game.vendorId);
  return found;
}

/** A list that stopped half way is not saved: the players missing from it would look fit. */
async function refreshInjuries(): Promise<boolean> {
  const { pages, complete } = await walk("injuries", (cursor) => injuriesUrl(cursor), (cursor) => `injuries:${cursor ?? 0}`);
  const games = [...live.values()].filter((entry) => entry.kind === "games");
  const report = complete ? reduceGoat([...games, ...pages], new Date().toISOString()).injuries : null;
  if (!report || report.entries.length === 0) {
    console.log("Injuries: no full answer.");
    return false;
  }
  // The same list again only moves its check time. There is nothing to publish.
  if (JSON.stringify(readJson<{ entries: unknown }>("real-injuries.json").entries) !== JSON.stringify(report.entries)) writeIfChanged("real-injuries.json", report);
  const age = checks.injuries === undefined ? "" : ` Last confirmed ${((Date.now() / 1000 - checks.injuries) / 60).toFixed(1)} minutes before.`;
  saveChecks({ ...checks, injuries: Math.floor(Date.now() / 1000) });
  console.log(`Injuries ${report.entries.length}.${age}`);
  return true;
}

async function refreshProjected(date: string): Promise<void> {
  let games = [...live.values()].filter((entry) => entry.kind === "games" && entry.key.includes(date));
  if (games.length === 0) {
    await refreshGames(date);
    games = [...live.values()].filter((entry) => entry.kind === "games" && entry.key.includes(date));
  }
  const { pages } = await walk("projected", (cursor) => projectedUrl(date, cursor), (cursor) => `projected:date:${date}:${cursor ?? 0}`);
  applyLineups(date, [...games, ...pages]);
}

/** The dated feed can be empty while the season list still has upcoming fives, the same pair pull-goat walks. */
async function refreshProjectedSeason(): Promise<void> {
  const dates = scheduledHorizonDates();
  if (dates.length === 0) return;
  for (const date of dates) {
    const games = [...live.values()].filter((entry) => entry.kind === "games" && entry.key.includes(date));
    if (games.length === 0) await refreshGames(date);
  }
  const { pages } = await walk("projected", (cursor) => projectedSeasonUrl(cursor), (cursor) => `projected:${cursor ?? 0}`);
  const games = [...live.values()].filter((entry) => entry.kind === "games" && dates.some((date) => entry.key.includes(date)));
  for (const date of dates) applyLineups(date, [...games, ...pages]);
}

/** Scheduled dates still inside the 7-day horizon, the same nights pull-goat asks for projections. */
function scheduledHorizonDates(): string[] {
  const today = easternDay(0);
  const end = easternDay(HORIZON_DAYS);
  return [
    ...new Set(
      readJson<SavedGameId[]>("real-game-ids.json")
        .filter((game) => game.season === SEASON && game.state === "scheduled" && game.date >= today && game.date <= end)
        .map((game) => game.date),
    ),
  ].sort();
}

async function refreshStandings(): Promise<void> {
  const url = new URL("https://api.balldontlie.io/nba/v1/standings");
  url.searchParams.set("season", String(SEASON));
  const body = await call(url.toString());
  if (body === null) return;
  const rows = savedStandingsFromResponse(body, SEASON);
  if (rows.length === 0) return;
  writeIfChanged("real-standings.json", rows);
  standingsFinals = finalsToday();
  standingsAt = Date.now();
  console.log(`Standings ${rows.length}.`);
}

function advancedUrl(cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/stats/advanced");
  url.searchParams.append("seasons[]", String(SEASON));
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

function shotsUrl(teamId: number, cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/shot_charts");
  url.searchParams.append("seasons[]", String(SEASON));
  url.searchParams.append("team_ids[]", String(teamId));
  url.searchParams.set("season_type", "regular");
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

/** The latest night whose games are all over and whose pace, usage or shot zones are not saved yet. */
function statsNight(): string | null {
  const rows = readJson<ScheduleRow[]>("real-schedule.json").filter((row) => (row.season ?? SEASON) === SEASON && row.date <= easternDay(0));
  const open = new Set(rows.filter((row) => row.status === "scheduled" || row.status === "live").map((row) => row.date));
  const done = [...new Set(rows.filter((row) => row.status === "final" && !open.has(row.date)).map((row) => row.date))].sort();
  const night = done.at(-1);
  if (!night) return null;
  const zones = readJson<{ date: string }[]>("real-shot-zones.json");
  const advanced = readJson<{ date: string }[]>("real-advanced.json");
  const have = zones.some((row) => row.date === night) && advanced.some((row) => row.date === night);
  return have ? null : night;
}

/**
 * Pace, usage and shot zones for a night that has finished. False when a page
 * did not arrive, so the night is tried again. A short answer changes nothing.
 */
async function refreshNightStats(): Promise<boolean> {
  const night = statsNight();
  if (!night) return true;
  const ids = readJson<SavedGameId[]>("real-game-ids.json");
  const advancedPages: GoatPage[] = [];
  for (let cursor: number | undefined, guard = 0; ; guard += 1) {
    if (guard >= 200) return false;
    const body = await call(advancedUrl(cursor));
    if (body === null) return false;
    advancedPages.push({ key: `advanced:${cursor ?? 0}`, kind: "advanced", body });
    const next = nextCursor(body);
    if (!next) break;
    cursor = next;
  }
  const advanced = advancedRows(advancedPages).filter((row) => row.season === SEASON);
  if (!advanced.some((row) => row.date === night)) return false;

  const shotPages: GoatPage[] = [];
  const teams = vendorTeamIds([...live.values()]);
  if (teams.length === 0) return false;
  for (const teamId of teams) {
    for (let cursor: number | undefined, guard = 0; ; guard += 1) {
      if (guard >= 200) return false;
      const body = await call(shotsUrl(teamId, cursor));
      if (body === null) return false;
      shotPages.push({ key: `shots:${SEASON}:${teamId}:${cursor ?? 0}`, kind: "shots", body });
      const next = nextCursor(body);
      if (!next) break;
      cursor = next;
    }
  }
  const zones = shotZones([...live.values(), ...shotPages], ids).filter((row) => row.season === SEASON);
  if (!zones.some((row) => row.date === night)) return false;

  writeIfChanged("real-advanced.json", [...readJson<{ season: number; date: string }[]>("real-advanced.json").filter((row) => row.season !== SEASON), ...advanced]);
  writeIfChanged("real-shot-zones.json", [...readJson<{ season: number; date: string }[]>("real-shot-zones.json").filter((row) => row.season !== SEASON), ...zones]);
  console.log(`Night stats ${night}: ${advanced.length} pace rows, ${zones.length} shot zones.`);
  return true;
}

async function refreshAverages(): Promise<void> {
  const pages: GoatPage[] = [];
  for (const [category, type] of averageFeeds) {
    const body = await call(averagesUrl(category, type));
    if (body === null) continue;
    const page: GoatPage = { key: `averages:${category}:${type}:0`, kind: "averages", body };
    remember(page);
    pages.push(page);
  }
  const fresh = teamAverages(pages).filter((row) => row.season === SEASON);
  if (fresh.length === 0) return;
  const existing = readJson<{ season: number }[]>("real-team-averages.json");
  writeIfChanged("real-team-averages.json", [...existing.filter((row) => row.season !== SEASON), ...fresh]);
  averagesFor = easternDay(0);
  console.log(`Team averages ${fresh.length}.`);
}

/** The week's games with props to ask for. One past its tip time waits until it is saved as started. */
function upcomingProps(): SavedGameId[] {
  const today = easternDay(0);
  const started = startedGames(readJson<ScheduleRow[]>("real-schedule.json"), Date.now());
  const end = easternDay(HORIZON_DAYS);
  return readJson<SavedGameId[]>("real-game-ids.json")
    .filter((game) => game.season === SEASON && game.date >= today && game.date <= end && ((game.state === "scheduled" && !started.has(pricedGame(game.date, game.away, game.home))) || game.state === "in_progress" || game.state === "final"))
    .sort((a, b) => a.date.localeCompare(b.date) || a.vendorId - b.vendorId);
}

const nbaTapeFailedAt = new Map<number, number>();
const NBA_TAPE_RETRY_MS = 30 * 60_000;
let nbaPlaysPreferEspn = false;

/** The saved tapes, held in memory so a live loop does not re-read the whole file on every ask. */
let nbaTapeRows: SavedPlayGame[] | null = null;

function currentNbaTapes(): SavedPlayGame[] {
  nbaTapeRows ??= readNbaPlayTapes();
  return nbaTapeRows;
}

function dueNbaTapes(): NbaPlayDue[] {
  return nbaTapesDue(
    readJson<RealScheduleRow[]>("real-schedule.json"),
    readJson<SavedGameId[]>("real-game-ids.json"),
    currentNbaTapes(),
    easternDay(-1),
    easternDay(0),
  );
}

function savedNbaTape(game: NbaPlayDue): SavedPlayGame | undefined {
  return currentNbaTapes().find((row) => nbaTapeKey(row) === nbaTapeKey(game) && row.plays.length > 0);
}

function writeNbaTape(tape: SavedPlayGame): void {
  const next = mergeNbaPlayTapes(currentNbaTapes(), [tape]);
  if (!writeNbaPlayTapes(next)) return;
  nbaTapeRows = next;
  nbaDirty = true;
  console.log(`Saved plays for ${tape.away} @ ${tape.home} ${tape.date}.`);
}

/** Checkpoint hits rebuild a missing final with no vendor call. Live games and a live-held freeze ask the vendor. */
function rebuildNbaTapesFromCheckpoint(): void {
  const checkpoint = loadNbaPlayCheckpoint();
  for (const game of dueNbaTapes()) {
    if (game.status !== "final") continue;
    const saved = savedNbaTape(game);
    if (saved && nbaTapeHeld(saved) === "live") continue;
    if (saved) continue;
    const tape = nbaTapeFromCheckpoint(game, checkpoint.get(nbaCheckpointKey(game.vendorId)));
    if (tape) writeNbaTape(tape);
  }
}

const nbaTapeLiveAt = new Map<number, number>();
/** ESPN event ids from the latest scoreboard, so a live tape does not ask for the board again. */
const espnEventIds = new Map<string, string>();

function nextNbaTape(): NbaPlayDue | null {
  const now = Date.now();
  const due = dueNbaTapes();
  const live = due.filter((game) => game.status === "live");
  if (live.length > 0) {
    return [...live].sort((a, b) => (nbaTapeLiveAt.get(a.vendorId) ?? 0) - (nbaTapeLiveAt.get(b.vendorId) ?? 0) || b.startsAt.localeCompare(a.startsAt) || a.vendorId - b.vendorId)[0] ?? null;
  }
  return due.find((game) => {
    const failed = nbaTapeFailedAt.get(game.vendorId);
    return failed === undefined || now - failed >= NBA_TAPE_RETRY_MS;
  }) ?? null;
}

/** One due tape. BallDontLie uses this round's allowance headers. */
async function refreshOneNbaTape(): Promise<boolean> {
  const game = nextNbaTape();
  if (!game) return false;
  const preferEspn = nbaPlaysPreferEspn || game.status === "live";
  if (remaining <= 0 && resetAt > Date.now() && !preferEspn) return false;
  const saved = savedNbaTape(game);
  const live = game.status === "live";
  const checkpoint = live ? new Map() : loadNbaPlayCheckpoint();
  const forceVendor = nbaTapeNeedsVendor(game, checkpoint, saved);
  try {
    const result = await fillNbaPlayTape(
      game,
      checkpoint,
      {
        balldontlie: (vendorId, startCursor) => fetchNbaBalldontliePlays(vendorId, callPlays, key, undefined, startCursor),
        espn: (row) => fetchNbaEspnPlays(row, defaultNbaPlayGet, undefined, espnEventIds.get(`${row.date}|${row.away}|${row.home}`)),
      },
      preferEspn,
      forceVendor,
      saved,
      !live,
    );
    if (game.status === "live") nbaTapeLiveAt.set(game.vendorId, Date.now());
    if (result.source === "espn") nbaPlaysPreferEspn = true;
    if (!result.tape) {
      if (game.status !== "live") nbaTapeFailedAt.set(game.vendorId, Date.now());
      console.log(`No plays for ${game.away} @ ${game.home} ${game.date}.`);
      return result.asked;
    }
    writeNbaTape(result.tape);
    nbaTapeFailedAt.delete(game.vendorId);
    return true;
  } catch (error) {
    if (game.status === "live") nbaTapeLiveAt.set(game.vendorId, Date.now());
    else nbaTapeFailedAt.set(game.vendorId, Date.now());
    console.log(`Plays for ${game.away} @ ${game.home} ${game.date} failed: ${(error as Error).message}`);
    return true;
  }
}

/** After the head jobs, take leftover allowance for tapes. Quiet hours may take more than one. A live pass asks each live game once, so the publish is not held behind a tape that keeps growing. */
async function refreshNbaTapes(liveOnly = false): Promise<void> {
  if (!liveOnly) rebuildNbaTapesFromCheckpoint();
  const liveCount = liveOnly ? dueNbaTapes().filter((game) => game.status === "live").length : 0;
  const most = liveOnly ? liveCount : quiet() ? Number.POSITIVE_INFINITY : 1;
  for (let taken = 0; taken < most; taken += 1) {
    const next = nextNbaTape();
    if (!next || (liveOnly && next.status !== "live")) break;
    if (remaining <= 0 && resetAt > Date.now() && !nbaPlaysPreferEspn && next.status !== "live") break;
    const moved = await refreshOneNbaTape();
    if (!moved) break;
  }
}

let collegePull: ChildProcess | null = null;
let collegePropsPull: ChildProcess | null = null;
let collegePropsAt = 0;
let collegeScoresAt = 0;
let collegeSlowAt = 0;
let collegeLaterOdds = 0;
let collegeDirty = true;
let collegeChecksAt = 0;
const collegeOddsTries = new Map<string, CheckTry>();

function collegeBusy(): boolean {
  return collegePull !== null || collegePropsPull !== null;
}

function collegeGames() {
  return readSavedCbbFromFiles().games;
}

function collegeIsQuiet(): boolean {
  return collegeQuiet(collegeGames(), Date.now(), cbbEasternDay(0), cbbEasternDay(-1));
}

function collegeNightsWithGames(): string[] {
  const dates = new Set(collegeGames().map((game) => game.date));
  return cbbHorizonDates().filter((date) => dates.has(date));
}

function collegeTonight(): string | null {
  const today = cbbEasternDay(0);
  const now = Date.now();
  return collegeGames().some((game) => game.date === today && game.status === "scheduled" && Date.parse(game.startsAt) > now) ? today : null;
}

function collegeNextNight(): string | null {
  const today = cbbEasternDay(0);
  return collegeNightsWithGames().find((date) => date > today) ?? null;
}

function collegeBoxesDue(): boolean {
  const saved = readSavedCbbFromFiles();
  const dates = cbbHorizonDates();
  return cbbFinalsMissingBox(saved.games, saved.logs, dates).length > 0 || cbbFinalsMissingTape(saved.games, saved.plays, dates).length > 0;
}

function collegeOddsDue(): string[] {
  const tonight = collegeTonight();
  const nextNight = collegeNextNight();
  const laterNights = collegeNightsWithGames().filter((date) => nextNight !== null && date > nextNight);
  return dueCbbOddsDates({ now: Date.now(), limit: 600, tonight, nextNight, laterNights, tries: collegeOddsTries, laterCursor: collegeLaterOdds });
}

/** College uses the NCAAB allowance in its own process, so NBA scores keep their turn. */
function startCollegePull(full: boolean, kind?: CbbRefreshKind, dates?: readonly string[]): void {
  if (!process.env.PICKPILOT_DATA || collegePull) return;
  const horizon = dates ?? cbbHorizonDates();
  const args = full ? [] : ["--refresh", kind ?? "scores", "--dates", horizon.join(",")];
  console.log(full ? "Filling the college save." : `Refreshing college ${kind ?? "scores"} ${horizon.join(", ")}.`);
  collegePull = spawn(process.execPath, ["--no-warnings", "--experimental-strip-types", "--import", "./Website/scripts/node-ts.mjs", "scripts/pull-cbb.mts", ...args], {
    cwd: root,
    stdio: "inherit",
    timeout: full ? 90 * 60_000 : kind === "boxes" || kind === "slow" ? 25 * 60_000 : 10 * 60_000,
    env: process.env,
  });
  collegePull.on("exit", (code) => {
    collegePull = null;
    if (kind === "scores" || full) collegeScoresAt = Date.now();
    if (kind === "slow") collegeSlowAt = Date.now();
    if (kind === "odds" && dates) {
      const ok = code === 0;
      for (const date of dates) collegeOddsTries.set(cbbOddsKey(date), { at: Date.now(), ok });
      if (ok) collegeLaterOdds += 1;
    }
    if (code !== 0) console.log(`College pull exited ${code ?? "missing"}.`);
    else {
      tablesBehind = true;
      collegeDirty = true;
      publishCbb();
    }
  });
}

function startCollegeWork(): void {
  if (!process.env.PICKPILOT_DATA || collegeBusy()) return;
  if (!cbbFilesReady()) {
    startCollegePull(true);
    return;
  }
  if (Date.now() - collegeScoresAt > collegeScoreEveryMs(collegeIsQuiet())) {
    startCollegePull(false, "scores");
    return;
  }
  const oddsDates = collegeOddsDue();
  if (oddsDates.length > 0) {
    startCollegePull(false, "odds", oddsDates);
    return;
  }
  if (collegeBoxesDue()) {
    startCollegePull(false, "boxes");
    return;
  }
  if (Date.now() - collegeSlowAt > 30 * 60_000) {
    startCollegePull(false, "slow");
    return;
  }
  if (Date.now() - collegePropsAt > 20 * 60_000) startCollegePropsPull();
}

/** Odds API college props, after the schedule is current. A missing key skips. */
function startCollegePropsPull(): void {
  if (!process.env.PICKPILOT_DATA || collegePull || collegePropsPull || !cbbFilesReady()) return;
  if (!readSecret("ODDS_API_KEY")) return;
  console.log("Pulling college player props.");
  collegePropsPull = spawn(process.execPath, ["--no-warnings", "--experimental-strip-types", "--import", "./Website/scripts/node-ts.mjs", "scripts/pull-cbb-props.mts"], {
    cwd: root,
    stdio: "inherit",
    timeout: 20 * 60_000,
    env: process.env,
  });
  collegePropsPull.on("exit", (code) => {
    collegePropsPull = null;
    collegePropsAt = Date.now();
    if (code !== 0) console.log(`College prop pull exited ${code ?? "missing"}.`);
    else tablesBehind = true;
  });
}

function publishCbb(): void {
  if (!publishing || collegePull || collegePropsPull || !cbbFilesReady()) return;
  const extra = collegeDirty ? [] : ["--checked"];
  if (!collegeDirty && Date.now() - collegeChecksAt < 55_000) return;
  const started = Date.now();
  const result = spawnSync(process.execPath, [...scriptArgs, "./scripts/publish-cbb.mts", ...extra], { cwd: websiteDir, stdio: "inherit", timeout: 10 * 60_000, env: { ...process.env, PICKPILOT_HOLDER: holder } });
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  if (result.status !== 0) {
    const timedOut = result.error && "code" in result.error && result.error.code === "ETIMEDOUT";
    console.log(`College publish exited ${timedOut ? "timeout" : (result.status ?? "missing")} after ${seconds}s.`);
  } else {
    collegeDirty = false;
    collegeChecksAt = Date.now();
  }
}

function takeLock(): void {
  mkdirSync(dirname(lockFile), { recursive: true });
  try {
    const pid = Number(readFileSync(lockFile, "utf8"));
    if (Number.isInteger(pid) && pid > 0) {
      try {
        process.kill(pid, 0);
        console.log(`Already running (${pid}).`);
        process.exit(75);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "EPERM") {
          console.log(`Already running (${pid}).`);
          process.exit(75);
        }
      }
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  writeFileSync(lockFile, `${process.pid}\n`);
  const release = () => {
    try {
      if (readFileSync(lockFile, "utf8").startsWith(String(process.pid))) unlinkSync(lockFile);
    } catch {
      /* the next start takes the lock */
    }
  };
  process.on("exit", release);
  const stop = () => {
    const client = publishing ? supabaseWriter() : null;
    const done = client ? releaseUpdaterLock(client, holder) : Promise.resolve();
    void done.finally(() => process.exit(0));
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

const SAVE_FILES = [
  "real-schedule.json",
  "real-lines.json",
  "real-bdl-lines.json",
  "real-player-games.json",
  "real-lineups.json",
  "real-injuries.json",
  "real-props.json",
  "real-shot-zones.json",
  "real-team-averages.json",
  "real-advanced.json",
  "real-standings.json",
  "real-game-ids.json",
];

async function recoverSave(): Promise<void> {
  if (SAVE_FILES.every((name) => existsSync(resolve(fixtureDir, name)))) return;
  const client = supabaseWriter();
  const saved = client ? await readNbaSnapshot(client) : null;
  if (!saved) throw new Error("The data folder is empty and the full save could not be read.");
  writeSavedNbaFiles(saved);
  console.log("Restored the saved files from the full save.");
}

async function recoverCbbSave(): Promise<void> {
  if (!process.env.PICKPILOT_DATA) return;
  mkdirSync(cbbDir(), { recursive: true });
  const files = CBB_SAVE_FILES.filter((name) => name !== "props.json");
  if (files.every((name) => existsSync(resolve(cbbDir(), name))) && cbbFilesReady()) {
    if (!existsSync(resolve(cbbDir(), "props.json"))) writeSavedCbbFiles(readSavedCbbFromFiles());
    return;
  }
  const client = supabaseWriter();
  const saved = client ? await readCbbSnapshot(client) : null;
  if (!saved) return;
  writeSavedCbbFiles(saved);
  console.log("Restored the college save from the full save.");
}

setInterval(() => {
  if (Date.now() - progressedAt > STALL_MS) {
    console.log("No progress for 10 minutes. Stopping so the service can restart.");
    process.exit(1);
  }
}, 30_000).unref();

takeLock();
await recoverSave();
await recoverCbbSave();
loadPreTip();
loadLive();
compactNbaPlayCheckpoint();
if (publishing) {
  const client = supabaseWriter();
  if (!client || !(await holdUpdaterLock(client, holder))) {
    console.log("Another updater holds the lock.");
    process.exit(1);
  }
}
console.log(`Keeping the files current. Allowance starts at ${limit} requests a minute.`);
if (!process.env.PICKPILOT_DATA) {
  const readyFile = resolve(process.env.HOME ?? "", "Library/Application Support/PickPilot/keep-current.ready");
  mkdirSync(dirname(readyFile), { recursive: true });
  writeFileSync(readyFile, `${process.pid}\n`);
}

while (true) {
  const today = easternDay(0);
  await refreshEspnScoreboards(today);
  if (nbaLiveNow()) {
    if (publishing) {
      const client = supabaseWriter();
      if (client && !(await holdUpdaterLock(client, holder))) {
        console.log("Another updater holds the lock.");
        process.exit(1);
      }
    }
    await refreshNbaTapes(true);
    publishNba();
    await refreshLiveOdds(today);
    publishNba();
    continue;
  }
  await refreshGames(today);
  const head: Array<() => Promise<void>> = [];
  const unfinished = unfinishedNights(readJson<ScheduleRow[]>("real-schedule.json"), today, Date.now(), nightTries);
  for (const date of unfinished) head.push(() => refreshNight(date));
  if (started(today)) head.push(() => refreshBox(today));
  else if (easternHour() < 10 && !unfinished.includes(easternDay(-1))) head.push(() => refreshGames(easternDay(-1)));
  const liveGames = inProgress(today);
  const lineup = liveGames[Math.floor(Date.now() / 60_000) % Math.max(1, liveGames.length)];
  if (lineup) head.push(() => refreshLineups(lineup));
  for (let count = propChecks(limit, head.length + 1); count > 0; count -= 1) head.push(refreshNextProp);

  const tail: Array<() => Promise<void>> = [];
  if (finalsToday() !== standingsFinals || Date.now() - standingsAt > 30 * 60_000) tail.push(() => refreshStandings());
  const projectedDates = scheduledHorizonDates();
  const nextNight = projectedDates.find((date) => date > today) ?? null;
  const laterNights = projectedDates.filter((date) => nextNight !== null && date > nextNight);
  const oddsDate = laterOddsNight(laterNights);
  if (oddsDate) {
    tail.push(async () => {
      await refreshOdds(oddsDate);
      oddsCursor += 1;
    });
  }
  const projectedDate = projectedDates[projectedCursor % Math.max(1, projectedDates.length)];
  if (projectedDate) {
    tail.push(async () => {
      await refreshProjected(projectedDate);
      projectedCursor += 1;
    });
  }
  if (Date.now() - projectedSeasonAt > 20 * 60_000) {
    tail.push(async () => {
      await refreshProjectedSeason();
      projectedSeasonAt = Date.now();
    });
  }

  const tonight = openGameIds(readJson<ScheduleRow[]>("real-schedule.json"), today, Date.now()).size > 0 ? today : null;
  const { take, left: room } = fitChecks(dueChecks({ now: Date.now(), limit, tonight, nextNight, tries }), limit - head.length);
  for (const check of take) head.push(() => runCheck(check));

  const extra: Array<() => Promise<void>> = [];
  for (let index = 0; index < Math.min(room, tail.length); index += 1) extra.push(tail[(tailCursor + index) % tail.length]!);

  const liveTrial = nbaLiveNow() && limit < 60;
  for (const [index, job] of [...head, ...extra].entries()) {
    if (remaining <= 0 && resetAt > Date.now()) break;
    // Leave two requests for the next live score and tape while the trial allowance is small.
    if (liveTrial && remaining <= 2) break;
    await job();
    // A job the allowance did not reach keeps its turn.
    if (index >= head.length) tailCursor += 1;
  }

  if (!nbaLiveNow()) await refreshNbaTapes();

  if (quiet()) {
    if (averagesFor !== today && finalsToday() > 0) await refreshAverages();
    if (statsNight()) await refreshNightStats();
    publishDaily();
  }

  if (process.env.PICKPILOT_DATA) startCollegeWork();

  if (publishing) {
    const client = supabaseWriter();
    if (client && !(await holdUpdaterLock(client, holder))) {
      console.log("Another updater holds the lock.");
      process.exit(1);
    }
  }
  if (nbaLiveNow()) await refreshEspnScoreboards(today);
  publishNba();
  publishChecks();
  publishCbb();
  startTableSync();
  flushLive();
  progressedAt = Date.now();

  const wait = remaining <= 0 ? Math.max(250, resetAt - Date.now() + 250) : limit >= 60 ? 1_000 : 5_000;
  await sleep(wait);
}
