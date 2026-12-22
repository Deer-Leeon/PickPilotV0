/**
 * One snapshot of the 2026-27 college slice the mockups gallery reads.
 * Not imported by the website. A request already in the checkpoint is not
 * asked a second time. A failed response leaves the previous files alone.
 *
 * BallDontLie NCAAB is asked first. When that key cannot reach a feed, the
 * same slice is saved from ESPN's public men's college basketball endpoints.
 * Neutral comes from ESPN's `neutralSite` flag and is never inferred.
 *
 *   node --experimental-strip-types scripts/pull-cbb.mts
 */
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CBB_SEASON,
  halvesFromSummary,
  mergeCbbTeams,
  savedCbbBoxesFromSummary,
  savedCbbGame,
  savedCbbGamesFromSchedule,
  savedCbbOddsFromSummary,
  savedCbbPoll,
  savedCbbPollFromSite,
  savedCbbStandingsFromBdl,
  savedCbbStandingsFromEspn,
  rankCbbStandings,
  savedCbbTeam,
  savedCbbTeamsFromSchedule,
  topClubIds,
  type SavedCbbGame,
  type SavedCbbOdds,
  type SavedCbbPlayerGame,
  type SavedCbbPlayGame,
  type SavedCbbPoll,
  type SavedCbbStanding,
  type SavedCbbTeam,
} from "../Website/src/data/fixtures/cbb/savedCbb.ts";
import { savedPlaysFromEspn } from "../Website/src/data/fixtures/nba/realPlays.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fixtureDir = resolve(root, "Website/src/data/fixtures/cbb");
const checkpointDir = resolve(root, "vendor-samples/cbb");
const checkpoint = resolve(checkpointDir, "pages.jsonl");
const GAP_MS = 12_500;
const ESPN_GAP_MS = 1_000;
const BDL = "https://api.balldontlie.io/ncaab/v1";
const ESPN = "https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball";
const ESPN_CORE = "https://sports.core.api.espn.com/v2/sports/basketball/leagues/mens-college-basketball/seasons/2027/types/2";

interface Page {
  key: string;
  source: "balldontlie" | "espn";
  body: unknown;
}

function readKey(): string {
  const text = readFileSync(resolve(root, ".env"), "utf8");
  const line = text.split("\n").find((entry) => entry.startsWith("BALLDONTLIE_API_KEY="));
  const key = line?.slice("BALLDONTLIE_API_KEY=".length).trim();
  if (!key) throw new Error("BALLDONTLIE_API_KEY is missing from .env");
  return key;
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

function loadCheckpoint(): Map<string, Page> {
  mkdirSync(checkpointDir, { recursive: true });
  const saved = new Map<string, Page>();
  try {
    for (const line of readFileSync(checkpoint, "utf8").split("\n")) {
      if (!line) continue;
      const page = JSON.parse(line) as Page;
      saved.set(page.key, page);
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  return saved;
}

function remember(saved: Map<string, Page>, page: Page): void {
  appendFileSync(checkpoint, `${JSON.stringify(page)}\n`);
  saved.set(page.key, page);
}

let asked = 0;
let lastSource: "balldontlie" | "espn" | null = null;

async function pace(source: "balldontlie" | "espn"): Promise<void> {
  if (asked > 0) await sleep(source === "espn" ? ESPN_GAP_MS : GAP_MS);
}

async function cached(
  saved: Map<string, Page>,
  key: string,
  source: "balldontlie" | "espn",
  load: () => Promise<unknown>,
): Promise<unknown> {
  const hit = saved.get(key);
  if (hit) return hit.body;
  await pace(source);
  const body = await load();
  remember(saved, { key, source, body });
  asked += 1;
  lastSource = source;
  return body;
}

async function bdlGet(path: string, key: string): Promise<{ status: number; body: unknown }> {
  return fetchJson(`${BDL}${path}`, { Authorization: key });
}

function closed(status: number): boolean {
  return status === 401 || status === 402 || status === 403;
}

async function espnGet(url: string): Promise<unknown> {
  const result = await fetchJson(url, { "User-Agent": "PickPilot-dev" });
  if (result.status !== 200) throw new Error(`ESPN ${url} responded ${result.status}`);
  return result.body;
}

function writeJson(name: string, value: unknown): void {
  writeFileSync(resolve(fixtureDir, name), `${JSON.stringify(value)}\n`);
}

const key = readKey();
const saved = loadCheckpoint();
console.log(`Checkpoint has ${saved.size} pages.`);

const siteRankings = await cached(saved, "espn|rankings", "espn", () => espnGet(`${ESPN}/rankings`));
let currentPoll = savedCbbPollFromSite(siteRankings, 0);
if (!currentPoll) {
  console.error("The current AP poll was not saved");
  process.exit(1);
}
const latestWeek = Number((siteRankings as { latestWeek?: { number?: number } }).latestWeek?.number) || currentPoll.week || 1;
currentPoll = { ...currentPoll, week: latestWeek };

const polls: SavedCbbPoll[] = [];
for (let week = 1; week <= latestWeek; week += 1) {
  const body = await cached(saved, `espn|poll|${week}`, "espn", () => espnGet(`${ESPN_CORE}/weeks/${week}/rankings/1?lang=en&region=us`));
  const poll = savedCbbPoll(body, week);
  if (!poll) {
    console.error(`AP poll week ${week} had no ranks`);
    process.exit(1);
  }
  polls.push(poll);
}

const clubs = topClubIds(polls[polls.length - 1] ?? currentPoll);
if (clubs.length < 5) {
  console.error("The latest AP poll did not name five clubs");
  process.exit(1);
}
console.log(`Gallery clubs ${clubs.join(", ")}.`);

let bdlStandings: unknown | null = saved.get("bdl|standings")?.body ?? null;
if (!saved.has("bdl|standings")) {
  await pace("balldontlie");
  const result = await bdlGet(`/standings?season=${CBB_SEASON}&per_page=100`, key);
  asked += 1;
  lastSource = "balldontlie";
  if (result.status === 200) {
    remember(saved, { key: "bdl|standings", source: "balldontlie", body: result.body });
    bdlStandings = result.body;
  } else {
    console.log(`BallDontLie NCAAB standings responded ${result.status}. Saving standings from ESPN.`);
    remember(saved, { key: "bdl|standings", source: "balldontlie", body: null });
  }
}

let bdlGamesOpen = false;
if (!saved.has("bdl|games-probe")) {
  await pace("balldontlie");
  const result = await bdlGet(`/games?season=${CBB_SEASON}&per_page=1`, key);
  asked += 1;
  lastSource = "balldontlie";
  if (result.status === 200) bdlGamesOpen = true;
  else if (closed(result.status)) console.log("BallDontLie NCAAB games are closed on this key. Saving games, boxes, odds, and plays from ESPN.");
  else {
    console.error(`BallDontLie games responded ${result.status}`);
    process.exit(1);
  }
  remember(saved, { key: "bdl|games-probe", source: "balldontlie", body: { open: bdlGamesOpen, status: result.status } });
} else {
  bdlGamesOpen = Boolean((saved.get("bdl|games-probe")?.body as { open?: boolean } | undefined)?.open);
}

if (bdlGamesOpen) {
  console.log("BallDontLie NCAAB games answered. This pull still saves games, boxes, odds, and plays from ESPN, which posts the neutral flag.");
}

const teams: SavedCbbTeam[] = [];
const gamesById = new Map<string, SavedCbbGame>();
for (const club of clubs) {
  const schedule = await cached(saved, `espn|schedule|${club}`, "espn", () => espnGet(`${ESPN}/teams/${club}/schedule`));
  teams.push(...savedCbbTeamsFromSchedule(schedule));
  const clubTeam = savedCbbTeam((schedule as { team?: unknown }).team);
  if (clubTeam) teams.push(clubTeam);
  for (const game of savedCbbGamesFromSchedule(schedule)) gamesById.set(game.id, game);
}

const clubSet = new Set(clubs);
const galleryGames = [...gamesById.values()].sort((a, b) => a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id));
const opponents = [...new Set(galleryGames.flatMap((game) => [game.away, game.home]).filter((id) => !clubSet.has(id)))].sort();
for (const opponent of opponents) {
  const schedule = await cached(saved, `espn|schedule|${opponent}`, "espn", () => espnGet(`${ESPN}/teams/${opponent}/schedule`));
  teams.push(...savedCbbTeamsFromSchedule(schedule));
  const clubTeam = savedCbbTeam((schedule as { team?: unknown }).team);
  if (clubTeam) teams.push(clubTeam);
  for (const game of savedCbbGamesFromSchedule(schedule)) {
    if (!gamesById.has(game.id)) gamesById.set(game.id, game);
  }
}

const boxes: SavedCbbPlayerGame[] = [];
const opening: SavedCbbOdds[] = [];
const latest: SavedCbbOdds[] = [];

for (const game of galleryGames) {
  const summary = await cached(saved, `espn|summary|${game.id}`, "espn", () => espnGet(`${ESPN}/summary?event=${game.id}`));
  const headerGame = savedCbbGame((summary as { header?: unknown }).header) ?? savedCbbGame(summary);
  if (headerGame) {
    gamesById.set(game.id, {
      ...game,
      ...headerGame,
      neutral: game.neutral ?? headerGame.neutral,
      awayHalves: headerGame.awayHalves ?? game.awayHalves,
      homeHalves: headerGame.homeHalves ?? game.homeHalves,
    });
  }
  const halves = halvesFromSummary(summary);
  const current = gamesById.get(game.id)!;
  gamesById.set(game.id, {
    ...current,
    awayHalves: current.awayHalves ?? halves.away,
    homeHalves: current.homeHalves ?? halves.home,
  });
  boxes.push(...savedCbbBoxesFromSummary(summary, gamesById.get(game.id)!, new Set([game.away, game.home, ...clubSet])));
  const odds = savedCbbOddsFromSummary(summary, gamesById.get(game.id)!);
  if (odds.open) opening.push(odds.open);
  if (odds.latest) latest.push(odds.latest);
}

const filledGames = [...gamesById.values()].sort((a, b) => a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id));

/** The game the gallery's pregame tabs use: the soonest not yet played, else the most recent. Matches `clubGame`. */
function nextGame(club: string): SavedCbbGame | null {
  const mine = filledGames.filter((game) => game.away === club || game.home === club);
  const upcoming = mine.filter((game) => game.status === "scheduled");
  if (upcoming[0]) return upcoming[0];
  return mine[mine.length - 1] ?? null;
}

const nextOpponents = [
  ...new Set(
    clubs.flatMap((club) => {
      const game = nextGame(club);
      if (!game) return [];
      return [game.away === club ? game.home : game.away];
    }),
  ),
].filter((id) => !clubSet.has(id));
for (const opponent of nextOpponents) {
  const finals = filledGames.filter((game) => game.status === "final" && (game.away === opponent || game.home === opponent));
  for (const game of finals) {
    const summary = await cached(saved, `espn|summary|${game.id}`, "espn", () => espnGet(`${ESPN}/summary?event=${game.id}`));
    boxes.push(...savedCbbBoxesFromSummary(summary, game, new Set([opponent])));
  }
}
console.log(`Next opponents ${nextOpponents.join(", ")}.`);

const seenRows = new Set<string>();
const uniqueBoxes = boxes.filter((row) => {
  const id = `${row.gameId}|${row.team}|${row.playerId}`;
  if (seenRows.has(id)) return false;
  seenRows.add(id);
  return true;
});

const plays: SavedCbbPlayGame[] = [];
for (const club of clubs) {
  const finals = filledGames
    .filter((game) => game.status === "final" && (game.away === club || game.home === club))
    .sort((a, b) => b.date.localeCompare(a.date) || b.startsAt.localeCompare(a.startsAt));
  const game = finals[0];
  if (!game) continue;
  const summary = saved.get(`espn|summary|${game.id}`)?.body;
  const tape = savedPlaysFromEspn(summary).map((play) => ({ ...play, x: null, y: null }));
  if (tape.length === 0) {
    console.error(`No plays for ${game.away} @ ${game.home} ${game.date}`);
    process.exit(1);
  }
  plays.push({ gameId: game.id, date: game.date, away: game.away, home: game.home, plays: tape });
}

let standings: SavedCbbStanding[] = [];
const espnStandings = await cached(saved, "espn|standings", "espn", () =>
  espnGet("https://site.api.espn.com/apis/v2/sports/basketball/mens-college-basketball/standings"),
);
const espnRows = savedCbbStandingsFromEspn(espnStandings);
if (bdlStandings) {
  const bdlRows = savedCbbStandingsFromBdl(bdlStandings);
  const byAbbr = new Map(mergeCbbTeams(teams).map((team) => [team.abbr, team.id]));
  const joined = bdlRows.flatMap((row) => {
    const team = byAbbr.get(row.abbr);
    return team ? [{ team, conference: row.conference, conferenceRank: row.conferenceRank, wins: row.wins, losses: row.losses, home: row.home, road: row.road }] : [];
  });
  standings = joined.length > 0 ? rankCbbStandings(joined) : espnRows;
  if (joined.length === 0) console.log("BallDontLie standings did not join to the saved clubs. Using ESPN conference tables.");
} else {
  standings = espnRows;
}

const mergedTeams = mergeCbbTeams(teams).map((team) => {
  const standing = standings.find((row) => row.team === team.id);
  return standing ? { ...team, conference: standing.conference } : team;
});

if (filledGames.length === 0 || boxes.length === 0 || polls.length === 0) {
  console.error("The college slice was incomplete. Previous files were left alone.");
  process.exit(1);
}

mkdirSync(fixtureDir, { recursive: true });
writeJson("clubs.json", { season: CBB_SEASON, clubs });
writeJson("teams.json", mergedTeams);
writeJson("games.json", filledGames);
writeJson("player-games.json", uniqueBoxes);
writeJson("standings.json", standings);
writeJson("polls.json", polls);
writeJson("odds.json", latest);
writeJson("opening-odds.json", opening);
writeJson("plays.json", plays);
console.log(
  `Wrote ${mergedTeams.length} teams, ${filledGames.length} games, ${uniqueBoxes.length} box rows, ${polls.length} polls, ${latest.length} latest odds, ${opening.length} opening odds, ${plays.length} tapes.`,
);
void lastSource;
