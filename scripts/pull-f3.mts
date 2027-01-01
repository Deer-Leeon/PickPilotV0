/**
 * Saves the F3 filter feeds the earlier pulls left out: the playoff flag,
 * player defensive rating, restricted-area and paint shot zones, and tracking
 * for drives, time of possession, and pull-ups. Safe to stop and run again.
 * Pages already on disk are not requested a second time.
 *
 *   node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/pull-f3.mts
 */
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { advancedRows, shotZones, trackingRows, type SavedAdvanced, type SavedShotZone, type SavedTracking } from "../Website/src/data/fixtures/nba/realGoatFeeds.ts";
import { nextCursor, scheduleGames, vendorTeamIds, type GoatKind, type GoatPage, type SavedGameId } from "../Website/src/data/fixtures/nba/realGoat.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fixtureDir = resolve(root, "Website/src/data/fixtures/nba");
const olderCheckpoint = resolve(root, "vendor-samples/balldontlie/pages.jsonl");
const checkpoint = resolve(root, "vendor-samples/balldontlie/f3-pages.jsonl");
const GAP_MS = 12_500;
const SEASONS = [2024, 2025, 2026] as const;
const TRACKING = ["drives", "possessions", "pullupshot"] as const;

function readKey(): string {
  const text = readFileSync(resolve(root, ".env"), "utf8");
  const line = text.split("\n").find((entry) => entry.startsWith("BALLDONTLIE_API_KEY="));
  const key = line?.slice("BALLDONTLIE_API_KEY=".length).trim();
  if (!key) throw new Error("BALLDONTLIE_API_KEY is missing from .env");
  return key;
}

const key = readKey();
const saved = new Map<string, GoatPage>();

function loadPages(path: string): void {
  try {
    const text = readFileSync(path, "utf8");
    for (const line of text.split("\n")) {
      if (!line) continue;
      const page = JSON.parse(line) as GoatPage;
      saved.set(page.key, page);
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

function remember(page: GoatPage): void {
  appendFileSync(checkpoint, `${JSON.stringify(page)}\n`);
  saved.set(page.key, page);
}

function savedList<T>(name: string): T[] {
  try {
    return JSON.parse(readFileSync(resolve(fixtureDir, name), "utf8")) as T[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return [];
  }
}

function writeJson(name: string, value: unknown): void {
  writeFileSync(resolve(fixtureDir, name), `${JSON.stringify(value)}\n`);
}

const sleep = (ms: number) => new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
let remaining = 1;
let resetAt = 0;

function noteLimit(response: Response): void {
  const left = Number(response.headers.get("x-ratelimit-remaining"));
  const reset = Number(response.headers.get("x-ratelimit-reset"));
  if (Number.isFinite(left)) remaining = left;
  if (Number.isFinite(reset) && reset > 0) resetAt = reset < 1e12 ? reset * 1000 : reset;
}

async function call(url: string): Promise<unknown> {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    if (remaining <= 0 && resetAt > Date.now()) {
      const pause = resetAt - Date.now() + 250;
      console.log(`Rate limit, waiting ${Math.round(pause / 1000)}s.`);
      await sleep(pause);
    }
    const response = await fetch(url, { headers: { Authorization: key }, signal: AbortSignal.timeout(60_000) });
    noteLimit(response);
    if (response.status === 429) {
      remaining = 0;
      if (resetAt <= Date.now()) resetAt = Date.now() + GAP_MS;
      continue;
    }
    if (response.status >= 500 && attempt < 5) {
      console.log(`Server ${response.status}, retrying.`);
      continue;
    }
    if (!response.ok) throw new Error(`${response.status} ${new URL(url).pathname} ${(await response.text()).slice(0, 180)}`);
    return response.json();
  }
  throw new Error(`Gave up on ${new URL(url).pathname}`);
}

async function walk(kind: GoatKind, urlFor: (cursor?: number) => string, keyFor: (cursor?: number) => string): Promise<void> {
  let cursor: number | undefined;
  for (let guard = 0; guard < 400; guard += 1) {
    const pageKey = keyFor(cursor);
    if (!saved.has(pageKey)) {
      const body = await call(urlFor(cursor));
      remember({ key: pageKey, kind, body });
      const count = Array.isArray((body as { data?: unknown }).data) ? (body as { data: unknown[] }).data.length : 0;
      console.log(`${pageKey} ${count}`);
    }
    const next = nextCursor(saved.get(pageKey)?.body);
    if (!next) return;
    cursor = next;
  }
  throw new Error(`Too many pages for ${kind}`);
}

function gamesUrl(season: number, cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/games");
  url.searchParams.append("seasons[]", String(season));
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

function advancedUrl(season: number, cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/stats/advanced");
  url.searchParams.append("seasons[]", String(season));
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

function shotsUrl(teamId: number, season: number, seasonType: string | null, cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/shot_charts");
  url.searchParams.append("seasons[]", String(season));
  url.searchParams.append("team_ids[]", String(teamId));
  if (seasonType) url.searchParams.set("season_type", seasonType);
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

function trackingUrl(type: string, season: number, cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/stats/tracking");
  url.searchParams.set("type", type);
  url.searchParams.append("seasons[]", String(season));
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

function pages(): GoatPage[] {
  return [...saved.values()];
}

function gameIds(): SavedGameId[] {
  return savedList<SavedGameId>("real-game-ids.json");
}

function writePostseason(): void {
  const flags = new Map<string, boolean>();
  for (const season of SEASONS) {
    for (const row of scheduleGames(pages(), season)) {
      if (typeof row.postseason === "boolean") flags.set(`${row.date}|${row.away}|${row.home}`, row.postseason);
    }
  }
  const schedule = savedList<{ date: string; away: string; home: string; postseason?: boolean }>("real-schedule.json");
  let marked = 0;
  const next = schedule.map((row) => {
    const flag = flags.get(`${row.date}|${row.away}|${row.home}`);
    if (flag === undefined || row.postseason === flag) return row;
    marked += 1;
    return { ...row, postseason: flag };
  });
  writeJson("real-schedule.json", next);
  console.log(`Playoff flag written on ${marked} games. Known flags ${flags.size}.`);
}

function writeAdvanced(): void {
  const incoming = advancedRows(pages());
  const byKey = new Map(incoming.map((row) => [`${row.season}|${row.date}|${row.team}|${row.playerId}`, row]));
  const held = savedList<SavedAdvanced>("real-advanced.json");
  let filled = 0;
  const next = held.map((row) => {
    const fresh = byKey.get(`${row.season}|${row.date}|${row.team}|${row.playerId}`);
    if (!fresh || fresh.defRating === undefined || row.defRating === fresh.defRating) return row;
    filled += 1;
    return { ...row, defRating: fresh.defRating ?? null };
  });
  for (const row of incoming) {
    const key = `${row.season}|${row.date}|${row.team}|${row.playerId}`;
    if (!held.some((item) => `${item.season}|${item.date}|${item.team}|${item.playerId}` === key)) next.push(row);
  }
  next.sort((a, b) => a.date.localeCompare(b.date) || a.team.localeCompare(b.team) || a.playerId - b.playerId);
  writeJson("real-advanced.json", next);
  console.log(`Defensive rating filled on ${filled} advanced rows.`);
}

function writeZones(): void {
  const zones = shotZones(pages(), gameIds());
  if (zones.length === 0) return;
  const seasons = new Set(zones.map((row) => row.season));
  const held = savedList<SavedShotZone>("real-shot-zones.json").filter((row) => !seasons.has(row.season));
  const next = [...held, ...zones].sort((a, b) => a.date.localeCompare(b.date) || a.team.localeCompare(b.team) || a.playerId - b.playerId || a.zone.localeCompare(b.zone));
  writeJson("real-shot-zones.json", next);
  console.log(`Shot zones ${next.length}.`);
}

function writeTracking(): void {
  const rows = trackingRows(pages(), gameIds());
  writeJson("real-tracking.json", rows);
  console.log(`Tracking rows ${rows.length}.`);
}

mkdirSync(dirname(checkpoint), { recursive: true });
loadPages(olderCheckpoint);
loadPages(checkpoint);
console.log(`Pages on hand ${saved.size}.`);

for (const season of [2025, 2026] as const) {
  await walk("games", (cursor) => gamesUrl(season, cursor), (cursor) => `games:${season}:${cursor ?? 0}`);
}
writePostseason();

await walk("advanced", (cursor) => advancedUrl(2025, cursor), (cursor) => `advanced:2025:${cursor ?? 0}`);
await walk("advanced", (cursor) => advancedUrl(2026, cursor), (cursor) => `advanced:2026:${cursor ?? 0}`);
writeAdvanced();

const teams = vendorTeamIds(pages());
if (teams.length === 0) throw new Error("No team ids on the saved games pages.");
for (const teamId of teams) {
  await walk("shots", (cursor) => shotsUrl(teamId, 2024, "playoffs", cursor), (cursor) => `shots:2024:playoffs:${teamId}:${cursor ?? 0}`);
}
writeZones();
for (const season of [2025, 2026] as const) {
  for (const teamId of teams) {
    await walk("shots", (cursor) => shotsUrl(teamId, season, null, cursor), (cursor) => `shots:${season}:${teamId}:${cursor ?? 0}`);
  }
  writeZones();
}

for (const season of SEASONS) {
  for (const type of TRACKING) {
    await walk("tracking", (cursor) => trackingUrl(type, season, cursor), (cursor) => `tracking:${type}:${season}:${cursor ?? 0}`);
  }
  writeTracking();
}

console.log("F3 feeds saved.");
