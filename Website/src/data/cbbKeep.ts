/**
 * College keep-current clocks and merges. The pull writes the save. These
 * functions decide which nights to ask, when college is quiet, and which
 * prices a started game may still take.
 */

import type { SavedCbbGame, SavedCbbOdds, SavedCbbPlayerGame, SavedCbbPlayGame } from "./fixtures/cbb/savedCbb";
import type { CheckTry } from "./checkRota";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** From this many requests a minute, tonight is checked every minute. */
const PAID_LIMIT = 60;
const TRIAL_ODDS = 4 * MINUTE;
const PAID_ODDS = MINUTE;
const NEXT_NIGHT_EVERY = 30 * MINUTE;
const RETRY_AFTER = MINUTE;

/** Yesterday through this many Eastern days ahead, the same coming week NBA uses. */
export const CBB_HORIZON_DAYS = 7;

export type CbbRefreshKind = "scores" | "odds" | "boxes" | "slow";

export function easternDay(offsetDays: number, now = Date.now()): string {
  const at = new Date(now + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(at);
}

function nextDay(date: string): string {
  const next = new Date(`${date}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}

/** Yesterday through the coming week. */
export function cbbHorizonDates(now = Date.now()): string[] {
  return Array.from({ length: CBB_HORIZON_DAYS + 2 }, (_, index) => easternDay(index - 1, now));
}

/**
 * GOAT date filters follow the UTC day. A late Eastern tip lands on the next
 * UTC date, so each Eastern night also asks for the following calendar day.
 */
export function goatDatesForEastern(dates: readonly string[]): string[] {
  return [...new Set(dates.flatMap((date) => [date, nextDay(date)]))].sort();
}

/** Studio game id, the same shape Games and the age line use. */
export function cbbStudioGameId(game: Pick<SavedCbbGame, "away" | "home">): string {
  return `cbb-${game.away}-cbb-${game.home}`;
}

/**
 * College is quiet when nothing is live, the next tip is more than two hours
 * away, and the last tip was more than three hours ago. NBA quiet does not
 * enter this.
 */
export function collegeQuiet(games: readonly Pick<SavedCbbGame, "date" | "startsAt" | "status">[], now: number, today: string, yesterday: string): boolean {
  if (games.some((game) => (game.date === today || game.date === yesterday) && game.status === "live")) return false;
  const rows = games.filter((game) => game.date === today);
  const nextTip = rows
    .filter((game) => game.status === "scheduled")
    .map((game) => Date.parse(game.startsAt))
    .filter((time) => Number.isFinite(time) && time > now)
    .sort((a, b) => a - b)[0];
  if (nextTip !== undefined && nextTip - now < 2 * HOUR) return false;
  const lastTip = rows
    .map((game) => Date.parse(game.startsAt))
    .filter(Number.isFinite)
    .sort((a, b) => b - a)[0];
  return lastTip === undefined || now - lastTip > 3 * HOUR;
}

export function collegeScoreEveryMs(quiet: boolean): number {
  return quiet ? 5 * MINUTE : MINUTE;
}

function started(game: Pick<SavedCbbGame, "status" | "startsAt">, now: number): boolean {
  if (game.status === "live" || game.status === "final") return true;
  const tip = Date.parse(game.startsAt);
  return Number.isFinite(tip) && tip <= now;
}

/**
 * Latest prices for games that have not started. A started game keeps the
 * last saved line. A started game with none stays unlined. An open game
 * that this round did not price keeps the line already saved.
 */
export function mergeCbbLatestOdds(
  previous: readonly SavedCbbOdds[],
  next: readonly SavedCbbOdds[],
  games: readonly SavedCbbGame[],
  now: number,
): SavedCbbOdds[] {
  const byId = new Map(games.map((game) => [game.id, game]));
  const open = next.filter((row) => {
    const game = byId.get(row.gameId);
    return game ? !started(game, now) : false;
  });
  return mergeOddsRows(previous, open);
}

/** Opening prices may still fill a started game that never saved an open. */
export function mergeCbbOpeningOdds(previous: readonly SavedCbbOdds[], next: readonly SavedCbbOdds[], games: readonly SavedCbbGame[], now: number): SavedCbbOdds[] {
  const byId = new Map(games.map((game) => [game.id, game]));
  const have = new Set(previous.map((row) => `${row.gameId}|${row.book}`));
  const taken = next.filter((row) => {
    const game = byId.get(row.gameId);
    if (!game) return false;
    if (!started(game, now)) return true;
    return !have.has(`${row.gameId}|${row.book}`);
  });
  return mergeOddsRows(previous, taken);
}

function mergeOddsRows(previous: readonly SavedCbbOdds[], next: readonly SavedCbbOdds[]): SavedCbbOdds[] {
  const rows = new Map(previous.map((row) => [`${row.gameId}|${row.book}`, row]));
  for (const row of next) rows.set(`${row.gameId}|${row.book}`, row);
  return [...rows.values()].sort((a, b) => a.date.localeCompare(b.date) || a.gameId.localeCompare(b.gameId) || a.book.localeCompare(b.book));
}

/** Finals in these nights that still have no saved box. A live game is left alone. */
export function cbbFinalsMissingBox(
  games: readonly SavedCbbGame[],
  logs: readonly SavedCbbPlayerGame[],
  dates: readonly string[],
): SavedCbbGame[] {
  const boxed = new Set(logs.map((row) => row.gameId));
  const nights = new Set(dates);
  return games.filter((game) => nights.has(game.date) && game.status === "final" && !boxed.has(game.id));
}

/** Finals in these nights that still have no saved tape. */
export function cbbFinalsMissingTape(
  games: readonly SavedCbbGame[],
  plays: readonly SavedCbbPlayGame[],
  dates: readonly string[],
): SavedCbbGame[] {
  const taped = new Set(plays.filter((row) => row.plays.length > 0).map((row) => row.gameId));
  const nights = new Set(dates);
  return games.filter((game) => nights.has(game.date) && game.status === "final" && !taped.has(game.id));
}

export function cbbOddsKey(date: string): string {
  return `odds:${date}`;
}

/** Tonight, then the next night, then one later night whose turn it is. */
export function dueCbbOddsDates({
  now,
  limit,
  tonight,
  nextNight,
  laterNights,
  tries,
  laterCursor,
}: {
  now: number;
  limit: number;
  tonight: string | null;
  nextNight: string | null;
  laterNights: readonly string[];
  tries: ReadonlyMap<string, CheckTry>;
  laterCursor: number;
}): string[] {
  const pace = limit >= PAID_LIMIT ? PAID_ODDS : TRIAL_ODDS;
  const due = (date: string, every: number) => {
    const last = tries.get(cbbOddsKey(date));
    return !last || now - last.at >= (last.ok ? every : RETRY_AFTER);
  };
  const dates: string[] = [];
  if (tonight && due(tonight, pace)) dates.push(tonight);
  if (nextNight && due(nextNight, NEXT_NIGHT_EVERY)) dates.push(nextNight);
  if (laterNights.length > 0) {
    const later = laterNights[laterCursor % laterNights.length]!;
    if (due(later, NEXT_NIGHT_EVERY)) dates.push(later);
  }
  return dates;
}

/** Open games on these nights that already have a saved line. */
export function openCbbLinedIds(
  games: readonly SavedCbbGame[],
  odds: readonly SavedCbbOdds[],
  dates: readonly string[],
  now: number,
): Map<string, string[]> {
  const lined = new Set(odds.map((row) => row.gameId));
  const nights = new Set(dates);
  const ids = new Map<string, string[]>();
  for (const game of games) {
    if (!nights.has(game.date) || game.status !== "scheduled" || started(game, now) || !lined.has(game.id)) continue;
    const list = ids.get(game.date) ?? [];
    list.push(cbbStudioGameId(game));
    ids.set(game.date, list);
  }
  return ids;
}
