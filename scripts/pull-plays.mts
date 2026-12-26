/**
 * Play-by-play for every 2026-27 NBA game that still needs a tape. Not
 * imported by the website. A live game is refreshed even when a tape is
 * already saved. A final whose tape was held while live is asked once more,
 * then frozen. A frozen final already in the checkpoint is rebuilt with no
 * vendor call. Live games fill first, then last night.
 *
 * BallDontLie is asked first. When that key cannot reach plays, the same
 * games are saved from ESPN's public summary. The website never calls either.
 *
 *   node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/pull-plays.mts
 *   node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/pull-plays.mts --limit 5
 *   node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/pull-plays.mts --gallery
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { nbaDir, readSecret } from "../Website/src/data/dataPaths.ts";
import type { SavedGameId, SavedPlayerGame } from "../Website/src/data/fixtures/nba/realGoat.ts";
import type { RealScheduleRow } from "../Website/src/data/fixtures/nba/realSchedule.ts";
import { mockupCast, type CastLine } from "../Website/src/lib/research/studio/mockupCast.ts";
import { nbaTapeKey, nbaTapeNeedsVendor, nbaTapesDue, type NbaPlayDue, type NbaPlayFinal } from "../Website/src/data/nbaPlaysKeep.ts";
import {
  defaultNbaPlayGet,
  fetchNbaBalldontliePlays,
  fetchNbaEspnPlays,
  fillNbaPlayTape,
  loadNbaPlayCheckpoint,
  readNbaPlayTapes,
  saveNbaPlayTape,
  writeNbaPlayTapes,
} from "../Website/src/data/nbaPlaysPull.ts";

const GAP_MS = 12_500;
const ESPN_GAP_MS = 1_000;
const SEASON = 2026;

function easternDay(offsetDays: number): string {
  const now = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(now);
}

function readKey(): string {
  const key = readSecret("BALLDONTLIE_API_KEY");
  if (!key) throw new Error("BALLDONTLIE_API_KEY is missing");
  return key;
}

function readJson<T>(name: string): T {
  return JSON.parse(readFileSync(resolve(nbaDir(), name), "utf8")) as T;
}

function argValue(flag: string): string | null {
  const index = process.argv.indexOf(flag);
  if (index < 0) return null;
  return process.argv[index + 1] ?? null;
}

function played(min: number | null): boolean {
  return min !== null && min > 0;
}

/** The five gallery clubs, from the same season totals the mockups page uses. */
function galleryClubs(): string[] {
  const logs = readJson<SavedPlayerGame[]>("real-player-games.json");
  const lines: CastLine[] = [];
  for (const row of logs) {
    if (row.season !== SEASON || !played(row.min)) continue;
    lines.push({
      id: String(row.playerId),
      name: row.name,
      team: row.team,
      position: row.position,
      date: row.date,
      pts: row.pts,
      reb: row.reb,
      ast: row.ast,
      fg3m: row.fg3m,
    });
  }
  return mockupCast(lines).map((club) => club.teamAbbr);
}

/** Each gallery club's most recent final, once. */
function galleryLatestKeys(): Set<string> {
  const schedule = readJson<RealScheduleRow[]>("real-schedule.json");
  const keys = new Set<string>();
  for (const club of galleryClubs()) {
    const finals = schedule
      .filter((row) => (row.season ?? SEASON) === SEASON && row.status === "final" && (row.away === club || row.home === club))
      .sort((a, b) => b.date.localeCompare(a.date) || b.startsAt.localeCompare(a.startsAt));
    const game = finals[0];
    if (game) keys.add(nbaTapeKey(game));
  }
  return keys;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const gallery = process.argv.includes("--gallery");
const limitRaw = argValue("--limit");
const limit = limitRaw === null ? null : Number(limitRaw);
if (limit !== null && (!Number.isInteger(limit) || limit < 1)) {
  console.error("--limit needs a whole number of games");
  process.exit(1);
}

const lastNight = easternDay(-1);
const today = easternDay(0);
const schedule = readJson<RealScheduleRow[]>("real-schedule.json");
const ids = readJson<SavedGameId[]>("real-game-ids.json");
let missing = nbaTapesDue(schedule, ids, readNbaPlayTapes(), lastNight, today);
if (gallery) {
  const keys = galleryLatestKeys();
  missing = missing.filter((game) => game.status === "final" && keys.has(nbaTapeKey(game)));
}
if (limit !== null) missing = missing.slice(0, limit);

if (missing.length === 0) {
  console.log("Every asked game already has a frozen tape.");
  process.exit(0);
}

console.log(
  `${gallery ? "Gallery" : "Due"} games ${missing.map((game) => `${game.away}@${game.home} ${game.date}`).join("; ")}.`,
);

const key = readKey();
const checkpoint = loadNbaPlayCheckpoint();
console.log(`Checkpoint has ${checkpoint.size} games.`);

let asked = 0;
let preferEspn = false;
let saved = 0;

const fetchers = {
  balldontlie: (vendorId: number, startCursor?: number) => fetchNbaBalldontliePlays(vendorId, defaultNbaPlayGet, key, () => sleep(GAP_MS), startCursor),
  espn: (game: NbaPlayFinal) => fetchNbaEspnPlays(game, defaultNbaPlayGet, () => sleep(ESPN_GAP_MS)),
};

for (const game of missing) {
  if (asked > 0) await sleep(preferEspn ? ESPN_GAP_MS : GAP_MS);
  try {
    const current = readNbaPlayTapes().find((row) => nbaTapeKey(row) === nbaTapeKey(game) && row.plays.length > 0);
    const result = await fillNbaPlayTape(game, checkpoint, fetchers, preferEspn, nbaTapeNeedsVendor(game, checkpoint, current), current);
    if (result.asked) asked += 1;
    if (result.source === "espn") preferEspn = true;
    if (!result.tape) {
      console.log(`No plays for ${game.away} @ ${game.home} ${game.date}.`);
      continue;
    }
    saveNbaPlayTape(result.tape);
    saved += 1;
    console.log(`Saved plays for ${game.away} @ ${game.home} ${game.date}.`);
  } catch (error) {
    console.log(`Plays for ${game.away} @ ${game.home} ${game.date} failed: ${(error as Error).message}`);
  }
}

if (gallery) {
  const keys = galleryLatestKeys();
  writeNbaPlayTapes(readNbaPlayTapes().filter((row) => keys.has(nbaTapeKey(row)) && row.plays.length > 0));
}

const tapes = readNbaPlayTapes();
console.log(`Wrote ${saved} new tapes. Save holds ${tapes.length} games, ${tapes.reduce((sum, row) => sum + row.plays.length, 0)} plays.`);
