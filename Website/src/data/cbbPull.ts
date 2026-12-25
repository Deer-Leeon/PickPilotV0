/**
 * Full 2026-27 college save from NCAAB GOAT. ESPN posts the neutral flag, the
 * game venue, and the AP poll publish time, and fills a feed GOAT cannot. The
 * website never imports this file. The live save is written only under
 * `PICKPILOT_DATA`.
 */

import { CBB_SEASON, rankCbbStandings, savedCbbGame, savedCbbGamesFromSchedule, savedCbbPoll, savedCbbTeam, savedCbbTeamsWithConference, topClubIds, uniqueSavedCbbGames, type SavedCbbGame, type SavedCbbOdds, type SavedCbbPlayGame, type SavedCbbPoll, type SavedCbbTeam } from "./fixtures/cbb/savedCbb";
import {
  espnGameKey,
  goatCbbBox,
  goatCbbGame,
  goatCbbOdds,
  goatCbbPlays,
  goatCbbPoll,
  goatCbbPollRanks,
  goatCbbStanding,
  goatCbbTeam,
  goatCbbTeams,
  mapCbbTeams,
  nextCbbCursor,
  savedCbbGameFromGoat,
  uniqueSavedCbbIds,
  type GoatCbbGameDraft,
  type SavedCbbIdMap,
} from "./fixtures/cbb/savedCbbGoat";
import type { SavedCbb } from "./savedCbbLoad";
import { readSavedCbbFromFiles } from "./savedCbbLoad";
import { writeSavedCbbFiles } from "./savedCbbFiles";
import { readSecret } from "./dataPaths";

const BDL = "https://api.balldontlie.io/ncaab/v1";
/** Railway is refused by site.api.espn.com. The web host serves the same college pages. */
const ESPN = "https://site.web.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball";
const ESPN_CORE = "https://sports.core.api.espn.com/v2/sports/basketball/leagues/mens-college-basketball/seasons/2027/types/2";
const ESPN_GAP_MS = 1_000;

export interface CbbPullOptions {
  /** When set, only these slate dates are refreshed on top of the current save. */
  dates?: readonly string[];
  log?: (line: string) => void;
}

let remaining = 1;
let resetAt = 0;
let limit = 5;
let lastEspnAt = 0;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function noteLimit(response: Response): void {
  const cap = Number(response.headers.get("x-ratelimit-limit"));
  const left = Number(response.headers.get("x-ratelimit-remaining"));
  const reset = Number(response.headers.get("x-ratelimit-reset"));
  if (Number.isFinite(cap) && cap > 0) limit = cap;
  if (Number.isFinite(left)) remaining = left;
  if (Number.isFinite(reset) && reset > 0) resetAt = reset < 1e12 ? reset * 1000 : reset;
}

async function fetchJson(url: string, headers?: Record<string, string>): Promise<{ status: number; body: unknown }> {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(60_000) });
  if (url.startsWith(BDL)) noteLimit(response);
  const text = await response.text();
  let body: unknown = null;
  try {
    body = JSON.parse(text) as unknown;
  } catch {
    body = null;
  }
  return { status: response.status, body };
}

async function bdlGet(path: string): Promise<unknown> {
  const key = readSecret("BALLDONTLIE_API_KEY");
  if (!key) throw new Error("BALLDONTLIE_API_KEY is missing");
  for (let attempt = 0; attempt < 6; attempt += 1) {
    if (remaining <= 0 && resetAt > Date.now()) await sleep(resetAt - Date.now() + 250);
    const result = await fetchJson(`${BDL}${path}`, { Authorization: key });
    if (result.status === 429) {
      remaining = 0;
      if (resetAt <= Date.now()) resetAt = Date.now() + 60_000;
      continue;
    }
    if (result.status >= 500 && attempt < 5) continue;
    if (result.status !== 200) throw new Error(`BallDontLie ${path} responded ${result.status}`);
    return result.body;
  }
  throw new Error(`BallDontLie ${path} did not answer`);
}

async function espnGet(url: string): Promise<unknown> {
  const wait = ESPN_GAP_MS - (Date.now() - lastEspnAt);
  if (wait > 0) await sleep(wait);
  lastEspnAt = Date.now();
  const result = await fetchJson(url, { "User-Agent": "PickPilot-dev" });
  if (result.status !== 200) throw new Error(`ESPN ${url} responded ${result.status}`);
  return result.body;
}

function pageRows(body: unknown): unknown[] {
  if (Array.isArray(body)) return body;
  const data = record(body)?.data;
  return Array.isArray(data) ? data : [];
}

async function bdlPages(path: string): Promise<unknown[]> {
  const rows: unknown[] = [];
  let cursor: number | null = null;
  for (let guard = 0; guard < 2_500; guard += 1) {
    const join = path.includes("?") ? "&" : "?";
    const page = await bdlGet(`${path}${join}per_page=100${cursor ? `&cursor=${cursor}` : ""}`);
    if (Array.isArray(page)) return page;
    rows.push(...pageRows(page));
    cursor = nextCbbCursor(page);
    if (!cursor) return rows;
  }
  throw new Error(`BallDontLie ${path} did not finish paging`);
}

function espnTeams(payload: unknown): SavedCbbTeam[] {
  const sports = record(payload)?.sports;
  const leagues = Array.isArray(sports) ? record(sports[0])?.leagues : null;
  const teams = Array.isArray(leagues) ? record(leagues[0])?.teams : null;
  const rows = Array.isArray(teams) ? teams : [];
  return rows.flatMap((row) => {
    const team = savedCbbTeam(record(row)?.team ?? row);
    return team ? [team] : [];
  });
}

function compactDate(date: string): string {
  return date.replaceAll("-", "");
}

function easternDay(offsetDays: number): string {
  const now = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(now);
}

/** Season nights from 1 November through a week ahead, for an ESPN fallback. */
function seasonDates(): string[] {
  const dates: string[] = [];
  const end = easternDay(7);
  for (let day = "2026-11-01"; day <= end; day = nextDay(day)) dates.push(day);
  return dates;
}

function nextDay(date: string): string {
  const next = new Date(`${date}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}

async function espnScoreboard(date: string): Promise<SavedCbbGame[]> {
  const body = await espnGet(`${ESPN}/scoreboard?dates=${compactDate(date)}&groups=50&limit=400`);
  const events = Array.isArray(record(body)?.events) ? (record(body)?.events as unknown[]) : [];
  return events.flatMap((event) => {
    const game = savedCbbGame(event);
    return game ? [game] : [];
  });
}

interface EspnGameBits {
  neutral: boolean | null;
  venue: SavedCbbGame["venue"];
}

async function espnNeutralByGame(dates: readonly string[], log: (line: string) => void): Promise<Map<string, EspnGameBits>> {
  const flags = new Map<string, EspnGameBits>();
  for (const date of dates) {
    try {
      for (const game of await espnScoreboard(date)) {
        flags.set(espnGameKey(game.date, game.away, game.home), { neutral: game.neutral, venue: game.venue ?? null });
      }
    } catch (error) {
      log(`ESPN scoreboard ${date} failed: ${(error as Error).message}`);
    }
  }
  return flags;
}

async function fillMissingNeutrals(games: SavedCbbGame[], flags: Map<string, EspnGameBits>, log: (line: string) => void): Promise<void> {
  const missing = games.filter((game) => !flags.has(espnGameKey(game.date, game.away, game.home)));
  const teams = [...new Set(missing.flatMap((game) => [game.away, game.home]))];
  for (const team of teams) {
    try {
      const schedule = await espnGet(`${ESPN}/teams/${team}/schedule`);
      for (const game of savedCbbGamesFromSchedule(schedule)) {
        flags.set(espnGameKey(game.date, game.away, game.home), { neutral: game.neutral, venue: game.venue ?? null });
      }
    } catch (error) {
      log(`ESPN schedule ${team} failed: ${(error as Error).message}`);
    }
  }
}

async function espnPollTimes(weeks: readonly number[], log: (line: string) => void): Promise<Map<number, string>> {
  const times = new Map<number, string>();
  for (const week of weeks) {
    try {
      const body = await espnGet(`${ESPN_CORE}/weeks/${week}/rankings/1?lang=en&region=us`);
      const poll = savedCbbPoll(body, week);
      if (poll) times.set(week, poll.publishedAt);
    } catch (error) {
      log(`ESPN poll week ${week} failed: ${(error as Error).message}`);
    }
  }
  return times;
}

function mergeOdds(previous: readonly SavedCbbOdds[], next: readonly SavedCbbOdds[]): SavedCbbOdds[] {
  const rows = new Map(previous.map((row) => [`${row.gameId}|${row.book}`, row]));
  for (const row of next) rows.set(`${row.gameId}|${row.book}`, row);
  return [...rows.values()].sort((a, b) => a.date.localeCompare(b.date) || a.gameId.localeCompare(b.gameId) || a.book.localeCompare(b.book));
}

function gameMap(games: readonly SavedCbbGame[], ids: readonly SavedCbbIdMap[]): Map<string, SavedCbbGame> {
  const byId = new Map(games.map((game) => [game.id, game]));
  const mapped = new Map<string, SavedCbbGame>();
  for (const row of ids) {
    const game = byId.get(row.id);
    if (game) mapped.set(row.vendorId, game);
  }
  return mapped;
}

function draftsFrom(rows: readonly unknown[]): GoatCbbGameDraft[] {
  return rows.flatMap((row) => {
    const game = goatCbbGame(row);
    return game ? [game] : [];
  });
}

async function goatGames(dates?: readonly string[]): Promise<GoatCbbGameDraft[]> {
  if (!dates?.length) return draftsFrom(await bdlPages(`/games?seasons[]=${CBB_SEASON}`));
  const rows: unknown[] = [];
  for (const date of dates) rows.push(...(await bdlPages(`/games?dates[]=${date}`)));
  return draftsFrom(rows);
}

/** Date filters miss most college boxes. A full pull reads the season; a refresh asks by game. */
async function goatBoxesForDates(
  games: readonly SavedCbbGame[],
  gameIds: readonly SavedCbbIdMap[],
  dates: readonly string[],
): Promise<unknown[]> {
  const vendorByGame = new Map(gameIds.map((row) => [row.id, row.vendorId]));
  const rows: unknown[] = [];
  for (const game of games) {
    if (!dates.includes(game.date) || game.status !== "final") continue;
    const vendor = vendorByGame.get(game.id);
    if (!vendor || vendor.startsWith("espn:")) continue;
    rows.push(...(await bdlPages(`/player_stats?game_ids[]=${vendor}`)));
  }
  return rows;
}

function espnDraft(game: SavedCbbGame): GoatCbbGameDraft {
  return {
    vendorId: `espn:${game.id}`,
    date: game.date,
    startsAt: game.startsAt,
    status: game.status,
    awayVendor: `espn:${game.away}`,
    homeVendor: `espn:${game.home}`,
    awayScore: game.awayScore,
    homeScore: game.homeScore,
    awayHalves: game.awayHalves,
    homeHalves: game.homeHalves,
  };
}

async function collectGames(
  teamIds: ReadonlyMap<string, string>,
  dates: readonly string[] | undefined,
  log: (line: string) => void,
): Promise<{ games: SavedCbbGame[]; gameIds: SavedCbbIdMap[] }> {
  let drafts: GoatCbbGameDraft[] = [];
  try {
    drafts = await goatGames(dates);
  } catch (error) {
    log(`NCAAB games failed: ${(error as Error).message}`);
  }
  const games: SavedCbbGame[] = [];
  const gameIds: SavedCbbIdMap[] = [];
  const seen = new Set<string>();
  const seenIds = new Set<string>();
  const espnIds = new Map([...teamIds.values()].map((id) => [`espn:${id}`, id]));
  const ids = new Map([...teamIds, ...espnIds]);
  for (const draft of drafts) {
    const game = savedCbbGameFromGoat(draft, ids, draft.vendorId.startsWith("espn:") ? draft.vendorId.slice(5) : draft.vendorId);
    if (!game || seenIds.has(game.id)) continue;
    games.push(game);
    gameIds.push({ vendorId: draft.vendorId, id: game.id });
    seen.add(espnGameKey(game.date, game.away, game.home));
    seenIds.add(game.id);
  }
  const fallbackDates = dates ?? seasonDates();
  for (const date of fallbackDates) {
    try {
      for (const espn of await espnScoreboard(date)) {
        const key = espnGameKey(espn.date, espn.away, espn.home);
        if (seen.has(key) || seenIds.has(espn.id)) continue;
        const draft = espnDraft(espn);
        const game = savedCbbGameFromGoat(draft, ids, espn.id);
        if (!game) continue;
        games.push({ ...game, neutral: espn.neutral, venue: espn.venue ?? null });
        gameIds.push({ vendorId: draft.vendorId, id: game.id });
        seen.add(key);
        seenIds.add(game.id);
      }
    } catch (error) {
      log(`ESPN games ${date} failed: ${(error as Error).message}`);
    }
  }
  return sortCbbGames(uniqueSavedCbbGames(games), uniqueSavedCbbIds(gameIds));
}

function sortCbbGames(games: SavedCbbGame[], gameIds: SavedCbbIdMap[]): { games: SavedCbbGame[]; gameIds: SavedCbbIdMap[] } {
  return {
    games: [...games].sort((a, b) => a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id)),
    gameIds,
  };
}

/**
 * Refresh keeps nights outside `dates`, then writes the pulled games.
 * A date feed can return a previous Eastern night's late tip, so a pulled
 * game also replaces the saved row with the same id.
 */
export function mergeCbbRefresh(
  previousGames: readonly SavedCbbGame[],
  previousIds: readonly SavedCbbIdMap[],
  pulledGames: readonly SavedCbbGame[],
  pulledIds: readonly SavedCbbIdMap[],
  dates: readonly string[],
): { games: SavedCbbGame[]; gameIds: SavedCbbIdMap[] } {
  const refresh = new Set(dates);
  const before = new Map(previousGames.map((game) => [game.id, game]));
  const pulled = new Set(pulledGames.map((game) => game.id));
  const keep = previousGames.filter((game) => !refresh.has(game.date) && !pulled.has(game.id));
  const next = pulledGames.map((game) => {
    const saved = before.get(game.id);
    const keptNeutral = game.neutral === null && saved?.neutral != null ? saved.neutral : game.neutral;
    const keptVenue = game.venue == null && saved?.venue != null ? saved.venue : game.venue;
    return keptNeutral === game.neutral && keptVenue === game.venue ? game : { ...game, neutral: keptNeutral, venue: keptVenue };
  });
  const games = uniqueSavedCbbGames([...keep, ...next]);
  const kept = new Set(games.map((game) => game.id));
  const gameIds = uniqueSavedCbbIds([...previousIds, ...pulledIds]).filter((row) => kept.has(row.id));
  return sortCbbGames(games, gameIds);
}

function conferenceId(value: unknown): string | null {
  const row = record(value);
  const id = row?.id;
  if (typeof id === "number" && Number.isFinite(id)) return String(id);
  if (typeof id === "string" && id.trim()) return id.trim();
  return goatCbbTeam(value)?.conferenceId ?? null;
}

/** Pull the full season, or refresh the named dates on top of the current save. */
export async function pullCbbSave(options: CbbPullOptions = {}): Promise<SavedCbb> {
  if (!process.env.PICKPILOT_DATA?.trim()) {
    throw new Error("College pull writes the Railway data folder. Set PICKPILOT_DATA.");
  }
  const log = options.log ?? console.log;
  const previous = options.dates ? readSavedCbbFromFiles() : null;
  if (options.dates && previous && !cbbSaveReady(previous)) {
    throw new Error("The college save is missing. Run the full pull first.");
  }
  log(`NCAAB allowance starts at ${limit} requests a minute.`);

  let goatTeams = [] as ReturnType<typeof goatCbbTeams>;
  try {
    goatTeams = goatCbbTeams({ data: await bdlPages("/teams") });
  } catch (error) {
    log(`NCAAB teams failed: ${(error as Error).message}`);
  }
  const espn = espnTeams(await espnGet(`${ESPN}/teams?limit=400`));
  const mapped = goatTeams.length > 0 ? mapCbbTeams(goatTeams, espn) : { teams: espn, ids: espn.map((team) => ({ vendorId: `espn:${team.id}`, id: team.id })), missed: [] as string[] };
  if (mapped.missed.length > 0) log(`Unmapped college clubs: ${mapped.missed.slice(0, 12).join("; ")}${mapped.missed.length > 12 ? "…" : ""}`);
  const teamIds = new Map(mapped.ids.map((row) => [row.vendorId, row.id]));
  const season = await collectGames(teamIds, options.dates, log);
  let games = season.games;
  let gameIds = season.gameIds;
  if (previous && options.dates) {
    ({ games, gameIds } = mergeCbbRefresh(previous.games, previous.gameIds, games, gameIds, options.dates));
  }

  const dates = [...new Set(games.map((game) => game.date))].sort();
  const flagDates = options.dates ?? dates;
  const flags = await espnNeutralByGame(flagDates, log);
  await fillMissingNeutrals(
    games.filter((game) => flagDates.includes(game.date)),
    flags,
    log,
  );
  games = games.map((game) => {
    const flag = flags.get(espnGameKey(game.date, game.away, game.home));
    if (flag === undefined) return game;
    return { ...game, neutral: flag.neutral, venue: flag.venue ?? game.venue ?? null };
  });

  const standings = [];
  try {
    const conferences = await bdlPages("/conferences");
    for (const conference of conferences) {
      const id = conferenceId(conference);
      if (!id) continue;
      const rows = await bdlPages(`/standings?season=${CBB_SEASON}&conference_id=${id}`);
      for (const row of rows) {
        const standing = goatCbbStanding(row, teamIds);
        if (standing) standings.push(standing);
      }
    }
  } catch (error) {
    log(`NCAAB standings failed: ${(error as Error).message}`);
  }

  const polls: SavedCbbPoll[] = [];
  try {
    const latestRanks = goatCbbPollRanks({ data: await bdlPages(`/rankings?season=${CBB_SEASON}`) }, teamIds);
    const latestWeek = latestRanks?.week ?? 1;
    const weeks = Array.from({ length: latestWeek }, (_, index) => index + 1);
    const published = await espnPollTimes(weeks, log);
    for (const week of weeks) {
      const ranked = goatCbbPollRanks({ data: await bdlPages(`/rankings?season=${CBB_SEASON}&week=${week}`) }, teamIds);
      const publishedAt = published.get(week);
      const poll = ranked && publishedAt ? goatCbbPoll(week, publishedAt, ranked.ranks) : null;
      if (poll) polls.push(poll);
    }
  } catch (error) {
    log(`NCAAB rankings failed: ${(error as Error).message}`);
  }

  const gamesByVendor = gameMap(games, gameIds);
  const boxDates = options.dates ?? dates;
  const logs = previous ? previous.logs.filter((row) => !boxDates.includes(row.date)) : [];
  const players = new Map((previous?.playerIds ?? []).map((row) => [row.vendorId, row.id]));
  try {
    const rows = options.dates?.length
      ? await goatBoxesForDates(games, gameIds, boxDates)
      : await bdlPages(`/player_stats?seasons[]=${CBB_SEASON}`);
    for (const row of rows) {
      const box = goatCbbBox(row, gamesByVendor, teamIds, players);
      if (box) logs.push(box);
    }
  } catch (error) {
    log(`NCAAB boxes failed: ${(error as Error).message}`);
    if (previous) logs.push(...previous.logs.filter((row) => boxDates.includes(row.date)));
  }

  const oddsDates = options.dates ?? dates;
  const latest: SavedCbbOdds[] = [];
  const opening: SavedCbbOdds[] = [];
  for (const date of oddsDates) {
    try {
      for (const row of await bdlPages(`/odds?dates[]=${date}`)) {
        const odds = goatCbbOdds(row, gamesByVendor);
        if (odds) latest.push(odds);
      }
    } catch (error) {
      log(`NCAAB odds ${date} failed: ${(error as Error).message}`);
    }
    try {
      for (const row of await bdlPages(`/odds/opening?dates[]=${date}`)) {
        const odds = goatCbbOdds(row, gamesByVendor);
        if (odds) opening.push(odds);
      }
    } catch (error) {
      log(`NCAAB opening odds ${date} failed: ${(error as Error).message}`);
    }
  }

  const plays: SavedCbbPlayGame[] = previous ? previous.plays.filter((row) => !boxDates.includes(row.date)) : [];
  for (const game of games.filter((row) => row.status === "final" && boxDates.includes(row.date))) {
    const vendor = gameIds.find((row) => row.id === game.id)?.vendorId;
    if (!vendor || vendor.startsWith("espn:")) {
      if (previous) {
        const kept = previous.plays.find((row) => row.gameId === game.id);
        if (kept) plays.push(kept);
      }
      continue;
    }
    try {
      const tape = goatCbbPlays({ data: await bdlPages(`/plays?game_id=${vendor}`) });
      if (tape.length === 0) {
        log(`No plays for ${game.away} @ ${game.home} ${game.date}`);
        continue;
      }
      plays.push({ gameId: game.id, date: game.date, away: game.away, home: game.home, plays: tape });
    } catch (error) {
      log(`NCAAB plays ${game.id} failed: ${(error as Error).message}`);
      const kept = previous?.plays.find((row) => row.gameId === game.id);
      if (kept) plays.push(kept);
    }
  }

  const clubs = topClubIds(polls[polls.length - 1] ?? previous?.polls.at(-1) ?? null);
  const rankedStandings = rankCbbStandings(standings.length > 0 ? standings : previous?.standings ?? []);
  const saved: SavedCbb = {
    revision: Math.floor(Date.now() / 1000),
    clubs: { season: CBB_SEASON, clubs },
    teams: savedCbbTeamsWithConference(previous ? mergeTeams(previous.teams, mapped.teams) : mapped.teams, rankedStandings),
    games,
    logs,
    standings: rankedStandings,
    polls: polls.length > 0 ? polls : previous?.polls ?? [],
    odds: previous ? mergeOdds(previous.odds, latest) : latest,
    openingOdds: previous ? mergeOdds(previous.openingOdds, opening) : opening,
    props: readSavedCbbFromFiles().props,
    plays,
    teamIds: mapped.ids,
    gameIds,
    playerIds: [...players.entries()].map(([vendorId, id]) => ({ vendorId, id })),
  };

  if (!cbbSaveReady(saved)) {
    throw new Error("The college save was incomplete. Previous files were left alone.");
  }
  writeSavedCbbFiles(saved);
  log(`Wrote ${saved.teams.length} teams, ${saved.games.length} games, ${saved.logs.length} box rows, ${saved.polls.length} polls, ${saved.odds.length} latest odds, ${saved.openingOdds.length} opening odds, ${saved.plays.length} tapes.`);
  return saved;
}

export function mergeTeams(before: readonly SavedCbbTeam[], next: readonly SavedCbbTeam[]): SavedCbbTeam[] {
  const teams = new Map(before.map((team) => [team.id, team]));
  for (const team of next) {
    const previous = teams.get(team.id);
    teams.set(team.id, previous ? { ...team, conference: team.conference ?? previous.conference } : team);
  }
  return [...teams.values()].sort((a, b) => a.abbr.localeCompare(b.abbr) || a.id.localeCompare(b.id));
}

export function cbbSaveReady(saved: SavedCbb): boolean {
  return saved.teams.length > 0 && saved.games.length > 0 && saved.logs.length > 0 && saved.polls.length > 0;
}

/** Date-filtered boxes left most finals empty. A live save needs a box on most finals. */
export function cbbBoxesReady(saved: SavedCbb): boolean {
  const finals = saved.games.filter((game) => game.status === "final");
  if (finals.length === 0) return saved.logs.length > 0;
  const withLogs = new Set(saved.logs.map((row) => row.gameId));
  const covered = finals.filter((game) => withLogs.has(game.id)).length;
  return covered >= Math.ceil(finals.length * 0.8);
}

export function cbbFilesReady(): boolean {
  const saved = readSavedCbbFromFiles();
  return cbbSaveReady(saved) && cbbBoxesReady(saved);
}
