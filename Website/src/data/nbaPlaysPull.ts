/**
 * Fetch and save one NBA play-by-play tape. The website never imports this
 * file. Paths follow `nbaDir()` and `balldontlieDir()`, so Railway writes
 * `/data/nba/real-plays.json` and `/data/balldontlie/plays.jsonl`.
 */

import { appendFileSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { balldontlieDir, nbaDir } from "./dataPaths";
import { nextCursor } from "./fixtures/nba/realGoat";
import { clubAbbr, savedPlaysFromEspn, savedPlaysFromResponse, type SavedPlayGame } from "./fixtures/nba/realPlays";
import {
  combineNbaPlayPages,
  mergeNbaPlayTapes,
  nbaCheckpointKey,
  nbaTapeFromCheckpoint,
  nbaTapeNeedsVendor,
  type NbaPlayDue,
  type NbaPlayFinal,
  type NbaPlayPage,
} from "./nbaPlaysKeep";

const BDL_BASES = ["https://api.balldontlie.io/v1/plays", "https://api.balldontlie.io/nba/v1/plays"] as const;
/** Railway is refused by site.api.espn.com. The web host serves the same NBA pages. */
const ESPN_HOSTS = [
  "https://site.api.espn.com/apis/site/v2/sports/basketball/nba",
  "https://site.web.api.espn.com/apis/site/v2/sports/basketball/nba",
] as const;

export type NbaPlayGet = (url: string, headers?: Record<string, string>) => Promise<{ status: number; body: unknown }>;

export interface NbaTapeFetch {
  balldontlie: (vendorId: number) => Promise<{ body: unknown | null; closed: boolean }>;
  espn: (game: NbaPlayFinal) => Promise<unknown | null>;
}

function playsFile(): string {
  return resolve(nbaDir(), "real-plays.json");
}

function checkpointFile(): string {
  return resolve(balldontlieDir(), "plays.jsonl");
}

export function readNbaPlayTapes(): SavedPlayGame[] {
  try {
    const parsed = JSON.parse(readFileSync(playsFile(), "utf8")) as unknown;
    return Array.isArray(parsed) ? (parsed as SavedPlayGame[]) : [];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export function writeNbaPlayTapes(rows: readonly SavedPlayGame[]): boolean {
  mkdirSync(nbaDir(), { recursive: true });
  const path = playsFile();
  const next = `${JSON.stringify(rows)}\n`;
  try {
    if (readFileSync(path, "utf8") === next) return false;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  writeFileSync(`${path}.part`, next);
  renameSync(`${path}.part`, path);
  return true;
}

export function loadNbaPlayCheckpoint(): Map<string, NbaPlayPage> {
  mkdirSync(dirname(checkpointFile()), { recursive: true });
  const saved = new Map<string, NbaPlayPage>();
  try {
    for (const line of readFileSync(checkpointFile(), "utf8").split("\n")) {
      if (!line) continue;
      const page = JSON.parse(line) as NbaPlayPage;
      saved.set(page.key, page);
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  return saved;
}

export function appendNbaPlayCheckpoint(page: NbaPlayPage): void {
  mkdirSync(dirname(checkpointFile()), { recursive: true });
  appendFileSync(checkpointFile(), `${JSON.stringify(page)}\n`);
}

function playsUrl(base: string, vendorId: number, cursor?: number): string {
  const url = new URL(base);
  url.searchParams.set("game_id", String(vendorId));
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

/** Walk every BallDontLie page. A later cursor is joined before the tape is saved. */
export async function fetchNbaBalldontliePlays(
  vendorId: number,
  get: NbaPlayGet,
  key: string,
  betweenPages?: () => Promise<void>,
): Promise<{ body: unknown | null; closed: boolean }> {
  for (const base of BDL_BASES) {
    const pages: unknown[] = [];
    let cursor: number | undefined;
    let opened = false;
    for (let guard = 0; guard < 20; guard += 1) {
      if (opened && betweenPages) await betweenPages();
      const result = await get(playsUrl(base, vendorId, cursor), { Authorization: key });
      if (result.status === 401 || result.status === 402 || result.status === 403) return { body: null, closed: true };
      if (result.status === 404 && !opened) break;
      if (result.status !== 200) return { body: null, closed: false };
      opened = true;
      pages.push(result.body);
      const next = nextCursor(result.body);
      if (!next) return { body: combineNbaPlayPages(pages), closed: false };
      cursor = next;
    }
    if (opened) return { body: null, closed: false };
  }
  return { body: null, closed: false };
}

function easternDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date(iso));
}

async function espnJson(get: NbaPlayGet, path: string): Promise<unknown | null> {
  for (const host of ESPN_HOSTS) {
    const result = await get(`${host}${path}`, { "User-Agent": "PickPilot-dev" });
    if (result.status === 200) return result.body;
  }
  return null;
}

export async function fetchNbaEspnPlays(game: NbaPlayFinal, get: NbaPlayGet, between?: () => Promise<void>): Promise<unknown | null> {
  const day = game.date.replaceAll("-", "");
  const board = await espnJson(get, `/scoreboard?dates=${day}`);
  if (!board) return null;
  const events = Array.isArray((board as { events?: unknown }).events) ? (board as { events: unknown[] }).events : [];
  let eventId: string | null = null;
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
    if (date === game.date && clubAbbr(away) === game.away && clubAbbr(home) === game.home) {
      eventId = row.id;
      break;
    }
  }
  if (!eventId) return null;
  if (between) await between();
  return espnJson(get, `/summary?event=${eventId}`);
}

export function tapeFromBodies(game: NbaPlayDue, source: "balldontlie" | "espn", body: unknown): SavedPlayGame | null {
  return nbaTapeFromCheckpoint(game, { key: nbaCheckpointKey(game.vendorId), source, body });
}

/**
 * One due tape. A checkpoint hit rebuilds with no vendor call, unless this
 * is a live refresh or a final freeze of a live-held tape. An empty or
 * failed answer leaves the previous save.
 */
export async function fillNbaPlayTape(
  game: NbaPlayDue,
  checkpoint: Map<string, NbaPlayPage>,
  fetchers: NbaTapeFetch,
  preferEspn: boolean,
  forceVendor = false,
): Promise<{ tape: SavedPlayGame | null; source: "balldontlie" | "espn" | null; asked: boolean }> {
  const checkpointPage = checkpoint.get(nbaCheckpointKey(game.vendorId));
  const rebuilt = nbaTapeFromCheckpoint(game, checkpointPage);
  if (!forceVendor && rebuilt && !nbaTapeNeedsVendor(game, checkpoint)) {
    return { tape: rebuilt, source: checkpointPage?.source ?? null, asked: false };
  }

  let source: "balldontlie" | "espn" | null = preferEspn ? "espn" : null;
  let body: unknown | null = null;
  if (source !== "espn") {
    const answer = await fetchers.balldontlie(game.vendorId);
    if (answer.closed) source = "espn";
    else if (answer.body && savedPlaysFromResponse(answer.body).length > 0) {
      source = "balldontlie";
      body = answer.body;
    } else source = "espn";
  }
  if (!body) {
    source = "espn";
    body = await fetchers.espn(game);
    if (!body || savedPlaysFromEspn(body).length === 0) return { tape: null, source, asked: true };
  }
  const page: NbaPlayPage = { key: nbaCheckpointKey(game.vendorId), source: source ?? "espn", body };
  appendNbaPlayCheckpoint(page);
  checkpoint.set(page.key, page);
  return { tape: tapeFromBodies(game, page.source, page.body), source: page.source, asked: true };
}

export function saveNbaPlayTape(tape: SavedPlayGame): boolean {
  return writeNbaPlayTapes(mergeNbaPlayTapes(readNbaPlayTapes(), [tape]));
}

export async function defaultNbaPlayGet(url: string, headers?: Record<string, string>): Promise<{ status: number; body: unknown }> {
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
