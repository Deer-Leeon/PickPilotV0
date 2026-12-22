/**
 * Play-by-play for the mockup Live game: the latest final of each of the five
 * gallery clubs. Not imported by the website. A game already in the checkpoint
 * is not requested a second time.
 *
 * BallDontLie is asked first. When that key cannot reach plays, the same
 * finals are saved from ESPN's public summary. The website never calls either.
 *
 *   node --experimental-strip-types scripts/pull-plays.mts
 */
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mockupCast, type CastLine } from "../Website/src/lib/research/studio/mockupCast.ts";
import {
  clubAbbr,
  savedPlaysFromEspn,
  savedPlaysFromResponse,
  type SavedPlayGame,
} from "../Website/src/data/fixtures/nba/realPlays.ts";
import type { SavedGameId, SavedPlayerGame } from "../Website/src/data/fixtures/nba/realGoat.ts";
import type { RealScheduleRow } from "../Website/src/data/fixtures/nba/realSchedule.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fixtureDir = resolve(root, "Website/src/data/fixtures/nba");
const checkpoint = resolve(root, "vendor-samples/balldontlie/plays.jsonl");
const out = resolve(fixtureDir, "real-plays.json");
const GAP_MS = 12_500;
const ESPN_GAP_MS = 1_000;
const SEASON = 2026;

function readKey(): string {
  const text = readFileSync(resolve(root, ".env"), "utf8");
  const line = text.split("\n").find((entry) => entry.startsWith("BALLDONTLIE_API_KEY="));
  const key = line?.slice("BALLDONTLIE_API_KEY=".length).trim();
  if (!key) throw new Error("BALLDONTLIE_API_KEY is missing from .env");
  return key;
}

function readJson<T>(name: string): T {
  return JSON.parse(readFileSync(resolve(fixtureDir, name), "utf8")) as T;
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

/** Each club's most recent final, once. */
function latestFinals(clubs: readonly string[]): SavedGameId[] {
  const schedule = readJson<RealScheduleRow[]>("real-schedule.json");
  const ids = readJson<SavedGameId[]>("real-game-ids.json");
  const byGame = new Map(ids.map((row) => [`${row.date}|${row.away}|${row.home}`, row]));
  const picked = new Map<number, SavedGameId>();
  for (const club of clubs) {
    const finals = schedule
      .filter((row) => (row.season ?? SEASON) === SEASON && row.status === "final" && (row.away === club || row.home === club))
      .sort((a, b) => b.date.localeCompare(a.date) || b.startsAt.localeCompare(a.startsAt));
    const game = finals[0];
    if (!game) continue;
    const saved = byGame.get(`${game.date}|${game.away}|${game.home}`);
    if (saved) picked.set(saved.vendorId, saved);
  }
  return [...picked.values()].sort((a, b) => a.date.localeCompare(b.date) || a.vendorId - b.vendorId);
}

interface PlayPage {
  key: string;
  source: "balldontlie" | "espn";
  body: unknown;
}

function loadCheckpoint(): Map<string, PlayPage> {
  mkdirSync(dirname(checkpoint), { recursive: true });
  const saved = new Map<string, PlayPage>();
  try {
    for (const line of readFileSync(checkpoint, "utf8").split("\n")) {
      if (!line) continue;
      const page = JSON.parse(line) as PlayPage;
      saved.set(page.key, page);
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  return saved;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson(url: string, headers?: Record<string, string>): Promise<{ status: number; body: unknown }> {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(60_000) });
  const text = await response.text();
  let body: unknown = null;
  try {
    body = JSON.parse(text) as unknown;
  } catch {
    body = null;
  }
  return { status: response.status, body };
}

async function fetchBalldontlie(vendorId: number, key: string): Promise<unknown | null> {
  const urls = [
    `https://api.balldontlie.io/v1/plays?game_id=${vendorId}`,
    `https://api.balldontlie.io/nba/v1/plays?game_id=${vendorId}`,
  ];
  for (const url of urls) {
    const result = await fetchJson(url, { Authorization: key });
    if (result.status === 200) return result.body;
    if (result.status === 401 || result.status === 402 || result.status === 403) return null;
    if (result.status !== 404) throw new Error(`Plays for ${vendorId} responded ${result.status}`);
  }
  return null;
}

function easternDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date(iso));
}

async function espnEventId(game: SavedGameId): Promise<string> {
  const day = game.date.replaceAll("-", "");
  const result = await fetchJson(`https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates=${day}`);
  if (result.status !== 200) throw new Error(`ESPN scoreboard for ${game.date} responded ${result.status}`);
  const events = Array.isArray((result.body as { events?: unknown }).events) ? (result.body as { events: unknown[] }).events : [];
  for (const event of events) {
    const row = event as {
      id?: string;
      date?: string;
      competitions?: { competitors?: { homeAway?: string; team?: { abbreviation?: string } }[] }[];
    };
    const competitors = row.competitions?.[0]?.competitors ?? [];
    const away = competitors.find((side) => side.homeAway === "away")?.team?.abbreviation;
    const home = competitors.find((side) => side.homeAway === "home")?.team?.abbreviation;
    if (!row.id || !away || !home) continue;
    const date = row.date ? easternDate(row.date) : game.date;
    if (date === game.date && clubAbbr(away) === game.away && clubAbbr(home) === game.home) return row.id;
  }
  throw new Error(`No ESPN event for ${game.away} @ ${game.home} ${game.date}`);
}

async function fetchEspn(game: SavedGameId): Promise<unknown> {
  const eventId = await espnEventId(game);
  await sleep(ESPN_GAP_MS);
  const result = await fetchJson(`https://site.api.espn.com/apis/site/v2/sports/basketball/nba/summary?event=${eventId}`);
  if (result.status !== 200) throw new Error(`ESPN summary for ${game.away} @ ${game.home} responded ${result.status}`);
  return result.body;
}

const clubs = galleryClubs();
const games = latestFinals(clubs);
if (games.length === 0) {
  console.error("No latest finals for the gallery clubs");
  process.exit(1);
}
console.log(`Gallery clubs ${clubs.join(", ")}. Games ${games.map((game) => `${game.away}@${game.home} ${game.date}`).join("; ")}.`);

const key = readKey();
const saved = loadCheckpoint();
console.log(`Checkpoint has ${saved.size} games.`);

let asked = 0;
let source: "balldontlie" | "espn" | null = saved.size > 0 ? ([...saved.values()][0]?.source ?? null) : null;

for (const game of games) {
  const pageKey = `plays|${game.vendorId}`;
  if (saved.has(pageKey)) continue;
  if (asked > 0) await sleep(source === "espn" ? ESPN_GAP_MS : GAP_MS);
  let body: unknown | null = null;
  if (source !== "espn") {
    body = await fetchBalldontlie(game.vendorId, key);
    if (body) source = "balldontlie";
  }
  if (!body) {
    if (source !== "espn") console.log("BallDontLie plays are closed on this key. Saving the same finals from ESPN.");
    source = "espn";
    body = await fetchEspn(game);
  }
  const page: PlayPage = { key: pageKey, source: source ?? "espn", body };
  appendFileSync(checkpoint, `${JSON.stringify(page)}\n`);
  saved.set(pageKey, page);
  asked += 1;
  console.log(`Saved plays for ${game.away} @ ${game.home} ${game.date}.`);
}

const rows: SavedPlayGame[] = games.map((game) => {
  const page = saved.get(`plays|${game.vendorId}`);
  const plays = page?.source === "espn" ? savedPlaysFromEspn(page.body) : savedPlaysFromResponse(page?.body);
  return {
    vendorId: game.vendorId,
    date: game.date,
    away: game.away,
    home: game.home,
    plays,
  };
});

if (rows.some((row) => row.plays.length === 0)) {
  console.error("A game came back with no plays");
  process.exit(1);
}

writeFileSync(out, `${JSON.stringify(rows)}\n`);
console.log(`Wrote ${rows.length} games, ${rows.reduce((sum, row) => sum + row.plays.length, 0)} plays.`);
