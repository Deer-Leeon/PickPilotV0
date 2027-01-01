/**
 * Pulls the NBA props only the Odds API posts, within a daily budget. The
 * updater calls it and merges the result. Tests pass a fake fetch.
 */

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import type { NightGame } from "./checkRota";
import { pricedGame, startedGames } from "./closingPrices";
import { balldontlieDir, nbaDir, readSecret } from "./dataPaths";
import type { SavedGameId, SavedLineup, SavedPlayerGame } from "./fixtures/nba/realGoat";
import type { SavedProp } from "./fixtures/nba/realGoatFeeds";
import { slateDate } from "./fixtures/nba/realLines";
import { NBA_TEAMS } from "./fixtures/nba/teams";
import { dailyBudget, dueOddsGames, gameRoster, matchNbaEvent, NBA_ODDS_BOOKS, NBA_ODDS_COST, NBA_ODDS_MARKETS, nbaPropsFromEvent, type OddsSpend } from "./nbaOddsProps";
import { askOddsApi, listOddsEvents, oddsApiUrl, type OddsApiEvent, type OddsApiEventOdds } from "./oddsApi";

const SPORT = "basketball_nba";
const KEEP_MS = 3 * 24 * 60 * 60_000;

export interface NbaOddsPullOptions {
  now?: number;
  fetch?: typeof fetch;
  log?: (line: string) => void;
  dir?: string;
  stateFile?: string;
  key?: string;
}

function read<T>(dir: string, name: string): T {
  return JSON.parse(readFileSync(resolve(dir, name), "utf8")) as T;
}

function readSpend(path: string, day: string, now: number): OddsSpend {
  let held: Partial<OddsSpend> = {};
  try {
    held = JSON.parse(readFileSync(path, "utf8")) as OddsSpend;
  } catch {
    /* first run */
  }
  const asked = Object.fromEntries(Object.entries(held.asked ?? {}).filter(([, at]) => now - at < KEEP_MS));
  return { day, spent: held.day === day ? (held.spent ?? 0) : 0, asked };
}

function writeSpend(path: string, spend: OddsSpend): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(`${path}.part`, JSON.stringify(spend));
  renameSync(`${path}.part`, path);
}

/** Fresh props for the games due now. Empty without a key, a due game or budget. */
export async function pullNbaOddsProps(options: NbaOddsPullOptions = {}): Promise<SavedProp[]> {
  const log = options.log ?? console.log;
  const key = options.key ?? readSecret("ODDS_API_KEY");
  if (!key) return [];
  const now = options.now ?? Date.now();
  const dir = options.dir ?? nbaDir();
  const stateFile = options.stateFile ?? resolve(balldontlieDir(), "odds-props.json");
  const fetchImpl: typeof fetch = options.fetch ?? ((url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(20_000) }));
  const day = slateDate(new Date(now).toISOString());

  const schedule = read<NightGame[]>(dir, "real-schedule.json").filter((row) => row.date === day);
  const started = startedGames(schedule, now);
  const tips = new Map(schedule.map((row) => [pricedGame(row.date, row.away, row.home), Date.parse(row.startsAt)]));
  if (![...tips].some(([game, tip]) => !started.has(game) && tip > now)) return [];
  const games = read<SavedGameId[]>(dir, "real-game-ids.json").filter((game) => game.date === day && game.state === "scheduled");

  const listed = await listOddsEvents(fetchImpl, SPORT, key);
  if (listed.remaining === null) {
    log("Odds API did not say how many credits are left. No NBA props asked.");
    return [];
  }
  const spend = readSpend(stateFile, day, now);
  const budget = dailyBudget(listed.remaining, listed.used ?? 0, spend.spent, now);
  const matched = new Map<number, { game: SavedGameId; event: OddsApiEvent }>();
  for (const event of listed.events) {
    const game = matchNbaEvent(event, games, NBA_TEAMS);
    if (game) matched.set(game.vendorId, { game, event });
  }
  const due = dueOddsGames(games.flatMap((game) => {
    const tip = tips.get(pricedGame(game.date, game.away, game.home));
    return tip !== undefined && matched.has(game.vendorId) ? [{ vendorId: game.vendorId, tip }] : [];
  }), spend, budget, now, tips.size);
  if (due.length === 0) return [];

  const logs = read<SavedPlayerGame[]>(dir, "real-player-games.json");
  const lineups = read<SavedLineup[]>(dir, "real-lineups.json");
  const fresh: SavedProp[] = [];
  for (const { vendorId } of due) {
    const { game, event } = matched.get(vendorId)!;
    try {
      const answer = await askOddsApi(fetchImpl, oddsApiUrl(SPORT, `events/${event.id}/odds`, key, {
        bookmakers: Object.keys(NBA_ODDS_BOOKS).join(","),
        markets: NBA_ODDS_MARKETS.join(","),
        oddsFormat: "american",
      }));
      spend.spent += answer.cost ?? NBA_ODDS_COST;
      spend.asked[vendorId] = now;
      writeSpend(stateFile, spend);
      const { props, unmatched } = nbaPropsFromEvent(answer.body as OddsApiEventOdds, game, gameRoster(game, logs, lineups));
      fresh.push(...props);
      log(`Odds API props ${game.away}@${game.home} ${props.length}. Spent ${spend.spent} of ${budget} today.${unmatched.length ? ` Unmatched: ${unmatched.join(", ")}.` : ""}`);
    } catch (error) {
      log(`Odds API props ${game.away}@${game.home}: ${(error as Error).message}`);
      break;
    }
  }
  return fresh;
}
