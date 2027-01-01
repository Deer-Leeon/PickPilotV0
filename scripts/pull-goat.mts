/**
 * One paced save of the NBA GOAT feeds: game ids, box scores, lineups, and
 * the current injury list. Not imported by the website. Safe to stop and run
 * again. A page already on disk is not requested a second time, except an
 * empty live prop or a dated projection for a game in the next week, and the
 * last page of the projection list. Books post those later, so a blank page
 * is asked again. Requests wait on the key's own rate-limit headers.
 *
 *   node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/pull-goat.mts
 *   node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/pull-goat.mts 2025
 *   node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/pull-goat.mts 2024
 */
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { lineGame, mergePrices, mergeProps, startedGames } from "../Website/src/data/closingPrices.ts";
import { mergeKeepingBackfill } from "../Website/src/data/nbaPropFill.ts";
import { keepFilledStats } from "../Website/src/data/nbaStatFill.ts";
import { saveBookProps } from "../Website/src/data/bookPropsFile.ts";
import { fetchActiveRosters } from "../Website/src/data/nbaRostersPull.ts";
import { advancedRows, bookProps, propsUrl, reduceFeeds, shotZones, trimPropsBody, type SavedProp } from "../Website/src/data/fixtures/nba/realGoatFeeds.ts";
import type { SavedGameLine } from "../Website/src/data/fixtures/nba/realLines.ts";
import {
  boxDates,
  chunk,
  nextCursor,
  reduceGoat,
  scheduleGames,
  scheduledDates,
  startedVendorIds,
  vendorTeamIds,
  type GoatKind,
  type GoatPage,
  type SavedPlayerGame,
} from "../Website/src/data/fixtures/nba/realGoat.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fixtureDir = resolve(root, "Website/src/data/fixtures/nba");
const checkpoint = resolve(root, "vendor-samples/balldontlie/pages.jsonl");
const liveFile = resolve(root, "vendor-samples/balldontlie/live.jsonl");
const GAP_MS = 12_500;
const LINEUP_BATCH = 15;
const CURRENT_SEASON = 2026;
const PRIOR_SEASON = 2025;
const OLDER_SEASON = 2024;
/** How many Eastern days ahead an empty live prop or projection is still asked for. */
const LIVE_HORIZON_DAYS = 7;
const averageFeeds: readonly (readonly [string, string])[] = [
  ["general", "base"],
  ["general", "opponent"],
  ["general", "advanced"],
  ["shooting", "by_zone_base"],
  ["shooting", "by_zone_opponent"],
];

function readKey(): string {
  const text = readFileSync(resolve(root, ".env"), "utf8");
  const line = text.split("\n").find((entry) => entry.startsWith("BALLDONTLIE_API_KEY="));
  const key = line?.slice("BALLDONTLIE_API_KEY=".length).trim();
  if (!key) throw new Error("BALLDONTLIE_API_KEY is missing from .env");
  return key;
}

const key = readKey();
const saved = new Map<string, GoatPage>();

function loadCheckpoint(): void {
  mkdirSync(dirname(checkpoint), { recursive: true });
  try {
    const text = readFileSync(checkpoint, "utf8");
    for (const line of text.split("\n")) {
      if (!line) continue;
      const page = JSON.parse(line) as GoatPage;
      saved.set(page.key, page);
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  try {
    const live = readFileSync(liveFile, "utf8");
    for (const line of live.split("\n")) {
      if (!line) continue;
      const page = JSON.parse(line) as GoatPage;
      saved.set(page.key, page);
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  console.log(`Checkpoint has ${saved.size} pages.`);
}

function remember(page: GoatPage): void {
  appendFileSync(checkpoint, `${JSON.stringify(page)}\n`);
  saved.set(page.key, page);
}

/** Eastern calendar day, shifted by whole days. Props and projections are dated this way. */
function easternDay(offsetDays: number): string {
  const now = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(now);
}

function inLiveWindow(date: string): boolean {
  return date >= easternDay(0) && date <= easternDay(LIVE_HORIZON_DAYS);
}

function listIsEmpty(body: unknown): boolean {
  const data = (body as { data?: unknown }).data;
  return Array.isArray(data) && data.length === 0;
}

/** The projection list stops at the page with no further cursor. Asking for that page again picks up lineups posted since the last save. */
function dropProjectedTail(): void {
  let tail: string | null = null;
  for (const [key, page] of saved) {
    if (!key.startsWith("projected:") || key.startsWith("projected:date:")) continue;
    if (!nextCursor(page.body)) tail = key;
  }
  if (tail) saved.delete(tail);
}

/** Forgets empty pages under one key prefix so the next walk requests them. */
function dropEmptyLive(prefix: string): void {
  for (const [key, page] of saved) {
    if (key.startsWith(prefix) && listIsEmpty(page.body)) saved.delete(key);
  }
}

function injuryStamp(): string | null {
  if (![...saved.values()].some((page) => page.kind === "injuries")) return null;
  try {
    const current = JSON.parse(readFileSync(resolve(fixtureDir, "real-injuries.json"), "utf8")) as { savedAt?: unknown };
    if (typeof current.savedAt === "string") return current.savedAt;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  return new Date().toISOString();
}

function publish(injuriesSavedAt: string | null = injuryStamp()): ReturnType<typeof reduceGoat> {
  const snapshot = reduceGoat([...saved.values()], injuriesSavedAt);
  writeFileSync(resolve(fixtureDir, "real-game-ids.json"), `${JSON.stringify(snapshot.ids)}\n`);
  writeFileSync(resolve(fixtureDir, "real-player-games.json"), `${JSON.stringify(keepFilledStats(savedList<SavedPlayerGame>("real-player-games.json"), snapshot.playerGames))}\n`);
  writeFileSync(resolve(fixtureDir, "real-lineups.json"), `${JSON.stringify(snapshot.lineups)}\n`);
  writeFileSync(resolve(fixtureDir, "real-injuries.json"), `${JSON.stringify(snapshot.injuries)}\n`);
  writeFileSync(resolve(fixtureDir, "real-goat-gaps.json"), `${JSON.stringify(snapshot.gaps)}\n`);
  console.log(
    `Saved ${snapshot.ids.length} game ids, ${snapshot.playerGames.length} player games, ${snapshot.lineups.length} lineups, ${snapshot.injuries.entries.length} injuries.`,
  );
  return snapshot;
}

/** A list as it is saved now, or an empty one before the first save. */
function savedList<T>(name: string): T[] {
  try {
    return JSON.parse(readFileSync(resolve(fixtureDir, name), "utf8")) as T[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return [];
  }
}

/** Writes the feeds. A started game keeps its last prices before tip. */
function publishFeeds(ids: ReturnType<typeof reduceGoat>["ids"]): void {
  const feeds = reduceFeeds([...saved.values()], ids);
  const started = startedGames(savedList("real-schedule.json"), Date.now());
  const lines = mergePrices(savedList<SavedGameLine>("real-bdl-lines.json"), feeds.lines, lineGame, started);
  const held = savedList<SavedProp>("real-props.json");
  const props = mergeKeepingBackfill(held, mergeProps(held, feeds.props, started));
  writeFileSync(resolve(fixtureDir, "real-team-averages.json"), `${JSON.stringify(feeds.averages)}\n`);
  writeFileSync(resolve(fixtureDir, "real-advanced.json"), `${JSON.stringify(feeds.advanced)}\n`);
  writeFileSync(resolve(fixtureDir, "real-bdl-lines.json"), `${JSON.stringify(lines)}\n`);
  writeFileSync(resolve(fixtureDir, "real-props.json"), `${JSON.stringify(props)}\n`);
  writeFileSync(resolve(fixtureDir, "real-shot-zones.json"), `${JSON.stringify(feeds.zones)}\n`);
  console.log(
    `Feeds: ${feeds.averages.length} team averages, ${feeds.advanced.length} advanced rows, ${lines.length} lines, ${props.length} props, ${feeds.zones.length} shot zones.`,
  );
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

function authFailed(status: number): boolean {
  return status === 401 || status === 402 || status === 403;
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
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 180);
      const error = new Error(`${response.status} ${new URL(url).pathname} ${detail}`) as Error & { status: number };
      error.status = response.status;
      if (authFailed(response.status)) throw error;
      throw error;
    }
    return response.json();
  }
  throw new Error(`Gave up on ${new URL(url).pathname}`);
}

async function callOptional(url: string): Promise<unknown | null> {
  try {
    return await call(url);
  } catch (error) {
    const status = typeof error === "object" && error !== null && "status" in error ? Number(error.status) : 0;
    if (authFailed(status)) throw error;
    if (status === 404) return { data: [] };
    console.log(error instanceof Error ? error.message : String(error));
    return null;
  }
}

function gamesUrl(season: number, cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/games");
  url.searchParams.append("seasons[]", String(season));
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

function boxUrl(date: string): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/box_scores");
  url.searchParams.set("date", date);
  return url.toString();
}

function lineupsUrl(ids: readonly number[], cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/lineups");
  for (const id of ids) url.searchParams.append("game_ids[]", String(id));
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

function projectedUrl(cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/projected_lineups");
  url.searchParams.append("seasons[]", String(CURRENT_SEASON));
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

function projectedDateUrl(date: string, cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/projected_lineups");
  url.searchParams.append("dates[]", date);
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

function averagesUrl(category: string, type: string, season: number, cursor?: number): string {
  const url = new URL(`https://api.balldontlie.io/nba/v1/team_season_averages/${category}`);
  url.searchParams.set("season", String(season));
  url.searchParams.set("season_type", "regular");
  url.searchParams.set("type", type);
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

function oddsUrl(date: string, opening: boolean, cursor?: number): string {
  const url = new URL(opening ? "https://api.balldontlie.io/nba/v2/odds/opening" : "https://api.balldontlie.io/v2/odds");
  url.searchParams.append("dates[]", date);
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

function shotsUrl(teamId: number, season: number, cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/shot_charts");
  url.searchParams.append("seasons[]", String(season));
  url.searchParams.append("team_ids[]", String(teamId));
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

async function walk(kind: GoatKind, urlFor: (cursor?: number) => string, keyFor: (cursor?: number) => string, optional = false): Promise<void> {
  let cursor: number | undefined;
  for (let guard = 0; guard < 500; guard += 1) {
    const pageKey = keyFor(cursor);
    const existing = saved.get(pageKey);
    if (existing) {
      const next = nextCursor(existing.body);
      if (!next) return;
      cursor = next;
      continue;
    }
    const body = optional ? await callOptional(urlFor(cursor)) : await call(urlFor(cursor));
    if (body === null) return;
    remember({ key: pageKey, kind, body });
    const count = Array.isArray((body as { data?: unknown }).data) ? (body as { data: unknown[] }).data.length : 0;
    console.log(`${pageKey} ${count}`);
    const next = nextCursor(body);
    if (!next) return;
    cursor = next;
  }
  throw new Error(`Too many pages for ${kind}`);
}

loadCheckpoint();
writeSchedule(PRIOR_SEASON);

// `node scripts/pull-goat.mts 2024` fetches 2024-25 schedule, boxes, advanced stats and shot zones.
// It merges into the saved files. The checkpoint does not hold 2025-26 or 2026-27, so a full rewrite would drop them.
if (process.argv[2] === "2024") {
  await pullOlderSeason();
  console.log("Feeds saved.");
  process.exit(0);
}

// `node scripts/pull-goat.mts 2025` fetches only last season. A full run still does it at the end.
if (process.argv[2] === "2025") {
  await walkSeason(PRIOR_SEASON, reduceGoat([...saved.values()], injuryStamp()));
  console.log("Feeds saved.");
  process.exit(0);
}

await walk("games", (cursor) => gamesUrl(CURRENT_SEASON, cursor), (cursor) => `games:${CURRENT_SEASON}:${cursor ?? 0}`);
await walk("games", (cursor) => gamesUrl(PRIOR_SEASON, cursor), (cursor) => `games:${PRIOR_SEASON}:${cursor ?? 0}`);
writeSchedule(CURRENT_SEASON);
let snapshot = publish();

for (const date of boxDates(snapshot.ids)) {
  const pageKey = `box:${date}`;
  if (saved.has(pageKey)) continue;
  const body = await callOptional(boxUrl(date));
  if (body === null) continue;
  remember({ key: pageKey, kind: "box", body });
  console.log(pageKey);
}
snapshot = publish();

for (const group of chunk(startedVendorIds(snapshot.ids, CURRENT_SEASON), LINEUP_BATCH)) {
  const label = group.join(",");
  await walk("lineups", (cursor) => lineupsUrl(group, cursor), (cursor) => `lineups:${label}:${cursor ?? 0}`, true);
}
dropProjectedTail();
await walk("projected", (cursor) => projectedUrl(cursor), (cursor) => `projected:${cursor ?? 0}`);
snapshot = publish();

const savedAt = injuryStamp() ?? new Date().toISOString();
await walk("injuries", (cursor) => injuriesUrl(cursor), (cursor) => `injuries:${cursor ?? 0}`);
snapshot = publish(savedAt);
console.log(`Gaps: ${snapshot.gaps.boxDates.length} box dates, ${snapshot.gaps.lineupIds.length} lineups.`);

const rosters = await fetchActiveRosters((url) => callOptional(url));
if (rosters && rosters.length > 0) {
  writeFileSync(resolve(fixtureDir, "real-rosters.json"), `${JSON.stringify(rosters)}\n`);
  console.log(`Saved ${rosters.length} active players.`);
} else {
  console.log("Active roster: no full answer.");
}

for (const date of scheduledDates(snapshot.ids, CURRENT_SEASON)) {
  if (inLiveWindow(date)) dropEmptyLive(`projected:date:${date}:`);
  await walk("projected", (cursor) => projectedDateUrl(date, cursor), (cursor) => `projected:date:${date}:${cursor ?? 0}`, true);
}
snapshot = publish();

for (const [category, type] of averageFeeds) {
  await walk("averages", (cursor) => averagesUrl(category, type, CURRENT_SEASON, cursor), (cursor) => `averages:${category}:${type}:${cursor ?? 0}`, true);
}
publishFeeds(snapshot.ids);

await walk("advanced", (cursor) => advancedUrl(CURRENT_SEASON, cursor), (cursor) => `advanced:${cursor ?? 0}`, true);
publishFeeds(snapshot.ids);

for (const date of boxDates(snapshot.ids).filter((date) => snapshot.ids.some((game) => game.date === date && game.season === CURRENT_SEASON))) {
  await walk("odds", (cursor) => oddsUrl(date, true, cursor), (cursor) => `odds:opening:${date}:${cursor ?? 0}`, true);
}
for (const date of scheduledDates(snapshot.ids, CURRENT_SEASON)) {
  await walk("odds", (cursor) => oddsUrl(date, false, cursor), (cursor) => `odds:live:${date}:${cursor ?? 0}`, true);
}
publishFeeds(snapshot.ids);

for (const game of snapshot.ids) {
  if (game.season !== CURRENT_SEASON) continue;
  const opening = game.state === "final" || game.state === "in_progress";
  if (!opening && game.state !== "scheduled") continue;
  const pageKey = `props:${opening ? "opening" : "live"}:${game.vendorId}`;
  const savedPage = saved.get(pageKey);
  const stillOpen = !opening && game.state === "scheduled" && inLiveWindow(game.date) && savedPage !== undefined && listIsEmpty(savedPage.body);
  if (savedPage && !stillOpen) continue;
  // Games already played keep the FanDuel lines the rest of the history has.
  const body = await callOptional(propsUrl(game.vendorId, opening, { fanduelOnly: opening }));
  if (body === null) continue;
  const page: GoatPage = { key: pageKey, kind: "props", body: trimPropsBody(body) };
  remember(page);
  if (!opening) saveBookProps(bookProps([page], [game]), startedGames(savedList("real-schedule.json"), Date.now()), resolve(dirname(liveFile), "prop-books"));
  const count = Array.isArray((body as { data?: unknown }).data) ? (body as { data: unknown[] }).data.length : 0;
  console.log(`${pageKey} ${count}`);
}
publishFeeds(snapshot.ids);

for (const teamId of vendorTeamIds([...saved.values()])) {
  await walk("shots", (cursor) => shotsUrl(teamId, CURRENT_SEASON, cursor), (cursor) => `shots:${CURRENT_SEASON}:${teamId}:${cursor ?? 0}`, true);
}
publishFeeds(snapshot.ids);

await walkSeason(PRIOR_SEASON, snapshot);
console.log("Feeds saved.");

/** Adds one season's games, and refreshes tip time, status, and score on rows already saved. */
function writeSchedule(season: number): void {
  const rows = scheduleGames([...saved.values()], season);
  const schedulePath = resolve(fixtureDir, "real-schedule.json");
  const existing = JSON.parse(readFileSync(schedulePath, "utf8")) as {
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
  }[];
  const incoming = new Map(rows.map((row) => [`${row.date}|${row.away}|${row.home}`, row]));
  let updated = 0;
  const refreshed = existing.map((row) => {
    const fresh = incoming.get(`${row.date}|${row.away}|${row.home}`);
    if (!fresh) return row;
    const rowSeason = row.season ?? (row.date < "2025-08-01" ? 2024 : row.date < "2026-08-01" ? 2025 : 2026);
    if (rowSeason !== season) return row;
    const clockChanged = (row.period ?? null) !== (fresh.period ?? null) || (row.clock ?? null) !== (fresh.clock ?? null) || (row.gameStatus ?? null) !== (fresh.gameStatus ?? null);
    const same =
      row.startsAt === fresh.startsAt &&
      row.status === fresh.status &&
      (row.awayScore ?? null) === fresh.awayScore &&
      (row.homeScore ?? null) === fresh.homeScore &&
      !clockChanged;
    if (same) return row;
    updated += 1;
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
  const seen = new Set(refreshed.map((row) => `${row.date}|${row.away}|${row.home}`));
  const added = rows
    .filter((row) => !seen.has(`${row.date}|${row.away}|${row.home}`))
    .map((row) => (row.status === "live" && row.clock ? { ...row, clockAt: new Date().toISOString() } : row));
  if (updated === 0 && added.length === 0) {
    console.log(`Schedule already current for ${season}.`);
    return;
  }
  const next = [...refreshed, ...added].sort(
    (a, b) => a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt) || a.away.localeCompare(b.away) || a.home.localeCompare(b.home),
  );
  writeFileSync(schedulePath, `${JSON.stringify(next)}\n`);
  console.log(`Schedule updated ${updated} and added ${added.length} games for ${season}.`);
}

/**
 * 2024-25 history for the Players chart: schedule, box scores, advanced stats
 * and shot zones. Lineups, odds and props stay off, because those feeds are
 * empty or unused for that season. Rows already saved for later seasons stay.
 */
async function pullOlderSeason(): Promise<void> {
  await walk("games", (cursor) => gamesUrl(OLDER_SEASON, cursor), (cursor) => `games:${OLDER_SEASON}:${cursor ?? 0}`);
  writeSchedule(OLDER_SEASON);
  const pages = [...saved.values()];
  const incoming = reduceGoat(pages, injuryStamp());
  const ids = mergeBy(
    savedList<ReturnType<typeof reduceGoat>["ids"][number]>("real-game-ids.json").filter((game) => game.season !== OLDER_SEASON),
    incoming.ids.filter((game) => game.season === OLDER_SEASON),
    (game) => String(game.vendorId),
  ).sort((a, b) => a.date.localeCompare(b.date) || a.away.localeCompare(b.away) || a.home.localeCompare(b.home));
  writeFileSync(resolve(fixtureDir, "real-game-ids.json"), `${JSON.stringify(ids)}\n`);

  for (const date of boxDates(ids).filter((date) => ids.some((game) => game.date === date && game.season === OLDER_SEASON))) {
    const pageKey = `box:${date}`;
    if (saved.has(pageKey)) continue;
    const body = await callOptional(boxUrl(date));
    if (body === null) continue;
    remember({ key: pageKey, kind: "box", body });
    console.log(pageKey);
  }
  const boxes = reduceGoat([...saved.values()], injuryStamp()).playerGames.filter((row) => row.season === OLDER_SEASON);
  const held = savedList<SavedPlayerGame>("real-player-games.json");
  const logs = [...held.filter((row) => row.season !== OLDER_SEASON), ...keepFilledStats(held.filter((row) => row.season === OLDER_SEASON), boxes)].sort(
    (a, b) => a.season - b.season || a.date.localeCompare(b.date) || a.away.localeCompare(b.away) || a.home.localeCompare(b.home) || a.playerId - b.playerId,
  );
  writeFileSync(resolve(fixtureDir, "real-player-games.json"), `${JSON.stringify(logs)}\n`);
  console.log(`Saved ${ids.length} game ids and ${logs.length} player games.`);

  await walk("advanced", (cursor) => advancedUrl(OLDER_SEASON, cursor), (cursor) => `advanced:${OLDER_SEASON}:${cursor ?? 0}`, true);
  const advanced = [
    ...savedList<{ season: number }>("real-advanced.json").filter((row) => row.season !== OLDER_SEASON),
    ...advancedRows([...saved.values()]).filter((row) => row.season === OLDER_SEASON),
  ];
  writeFileSync(resolve(fixtureDir, "real-advanced.json"), `${JSON.stringify(advanced)}\n`);
  console.log(`Advanced rows ${advanced.length}.`);

  for (const teamId of vendorTeamIds([...saved.values()])) {
    await walk("shots", (cursor) => shotsUrl(teamId, OLDER_SEASON, cursor), (cursor) => `shots:${OLDER_SEASON}:${teamId}:${cursor ?? 0}`, true);
  }
  const zones = [
    ...savedList<{ season: number }>("real-shot-zones.json").filter((row) => row.season !== OLDER_SEASON),
    ...shotZones([...saved.values()], ids).filter((row) => row.season === OLDER_SEASON),
  ];
  writeFileSync(resolve(fixtureDir, "real-shot-zones.json"), `${JSON.stringify(zones)}\n`);
  console.log(`Shot zones ${zones.length}. Season ${OLDER_SEASON} saved.`);
}

function mergeBy<T>(held: readonly T[], incoming: readonly T[], keyOf: (row: T) => string): T[] {
  const next = new Map(held.map((row) => [keyOf(row), row]));
  for (const row of incoming) next.set(keyOf(row), row);
  return [...next.values()];
}

/** Lineups, opening lines, props, averages, advanced stats, and regular-season shot charts for one season. Pages already saved are skipped. */
async function walkSeason(season: number, snapshot: ReturnType<typeof reduceGoat>): Promise<void> {
  for (const group of chunk(startedVendorIds(snapshot.ids, season), LINEUP_BATCH)) {
    const label = group.join(",");
    await walk("lineups", (cursor) => lineupsUrl(group, cursor), (cursor) => `lineups:${label}:${cursor ?? 0}`, true);
  }
  snapshot = publish();

  for (const [category, type] of averageFeeds) {
    await walk(
      "averages",
      (cursor) => averagesUrl(category, type, season, cursor),
      (cursor) => `averages:${category}:${type}:${season}:${cursor ?? 0}`,
      true,
    );
  }
  publishFeeds(snapshot.ids);

  await walk("advanced", (cursor) => advancedUrl(season, cursor), (cursor) => `advanced:${season}:${cursor ?? 0}`, true);
  publishFeeds(snapshot.ids);

  const dates = boxDates(snapshot.ids).filter((date) => snapshot.ids.some((game) => game.date === date && game.season === season));
  for (const date of dates) {
    await walk("odds", (cursor) => oddsUrl(date, true, cursor), (cursor) => `odds:opening:${date}:${cursor ?? 0}`, true);
  }
  publishFeeds(snapshot.ids);

  for (const game of snapshot.ids) {
    if (game.season !== season || (game.state !== "final" && game.state !== "in_progress")) continue;
    const pageKey = `props:opening:${game.vendorId}`;
    if (saved.has(pageKey)) continue;
    const body = await callOptional(propsUrl(game.vendorId, true, { fanduelOnly: true }));
    if (body === null) continue;
    remember({ key: pageKey, kind: "props", body });
    const count = Array.isArray((body as { data?: unknown }).data) ? (body as { data: unknown[] }).data.length : 0;
    console.log(`${pageKey} ${count}`);
  }
  publishFeeds(snapshot.ids);

  for (const teamId of vendorTeamIds([...saved.values()])) {
    await walk("shots", (cursor) => shotsUrl(teamId, season, cursor), (cursor) => `shots:${season}:${teamId}:${cursor ?? 0}`, true);
  }
  publishFeeds(snapshot.ids);
  console.log(`Season ${season} saved.`);
}
