const MINUTE = 60_000;
/** A check that failed or stopped half way is tried again after this. */
const RETRY_AFTER = MINUTE;
/** The next night with games. */
const NEXT_NIGHT_EVERY = 30 * MINUTE;
/** From this many requests a minute, tonight is checked every minute. */
const PAID_LIMIT = 60;
/** A minute under the age each may reach, because a round takes about one on the trial. */
const TRIAL = { odds: 4 * MINUTE, injuries: 9 * MINUTE };
const PAID = { odds: MINUTE, injuries: 4 * MINUTE };
/** Requests one check of a night's odds, or of the injury list, takes. */
const CHECK_COST = 2;
/** The shortest time between two publishes, so a large allowance does not publish without a pause. */
export const PUBLISH_EVERY_MS = 45_000;
/** While an NBA game is live, a changed tape or score goes up on the next round. */
export const PUBLISH_LIVE_MS = 0;

/** How long to wait between publishes. A live NBA game does not wait the usual pause. */
export function publishEveryMs(nbaLive: boolean): number {
  return nbaLive ? PUBLISH_LIVE_MS : PUBLISH_EVERY_MS;
}

export type Check = { kind: "odds"; date: string } | { kind: "injuries" };

/** The last try, whether or not it worked. */
export interface CheckTry {
  at: number;
  ok: boolean;
}

export function checkKey(check: Check): string {
  return check.kind === "odds" ? `odds:${check.date}` : check.kind;
}

/** The odds and injury checks whose turn it is, most urgent first. A night with no game left to start is null. */
export function dueChecks({ now, limit, tonight, nextNight, tries }: {
  now: number;
  /** Requests a minute. */
  limit: number;
  tonight: string | null;
  nextNight: string | null;
  tries: ReadonlyMap<string, CheckTry>;
}): Check[] {
  const pace = limit >= PAID_LIMIT ? PAID : TRIAL;
  const due = (check: Check, every: number) => {
    const last = tries.get(checkKey(check));
    return !last || now - last.at >= (last.ok ? every : RETRY_AFTER);
  };
  const checks: (readonly [Check, number])[] = [
    ...(tonight ? [[{ kind: "odds", date: tonight }, pace.odds] as const] : []),
    [{ kind: "injuries" }, pace.injuries],
    ...(nextNight ? [[{ kind: "odds", date: nextNight }, NEXT_NIGHT_EVERY] as const] : []),
  ];
  return checks.filter(([check, every]) => due(check, every)).map(([check]) => check);
}

/** Tonight's odds and the next night's odds. Injuries stay off a live round. */
export function liveOddsChecks(args: {
  now: number;
  limit: number;
  tonight: string | null;
  nextNight: string | null;
  tries: ReadonlyMap<string, CheckTry>;
}): Check[] {
  return dueChecks(args).filter((check) => check.kind === "odds");
}

/** The due checks this round has room for, always at least one, and the requests left for everything else. */
export function fitChecks(due: readonly Check[], room: number): { take: Check[]; left: number } {
  const take = due.slice(0, Math.max(1, Math.floor(room / CHECK_COST)));
  return { take, left: take.length > 0 ? Math.max(0, room - take.length * CHECK_COST) : Math.max(1, room) };
}

export interface NightGame {
  date: string;
  startsAt: string;
  status?: string;
  away: string;
  home: string;
}

/** The night's games that have not started, as "cha-orl". Past the tip time a price can be an in-play one. */
export function openGameIds(rows: readonly NightGame[], date: string, now: number): Set<string> {
  return new Set(
    rows.filter((row) => row.date === date && row.status === "scheduled" && Date.parse(row.startsAt) > now).map((row) => `${row.away}-${row.home}`.toLowerCase()),
  );
}

const DAY = 24 * 60 * MINUTE;
const UNFINISHED_DAYS = 7;
const UNFINISHED_EVERY = 10 * MINUTE;

/**
 * Past nights of the last week with a game not saved as over, oldest first.
 * Last night's game still being played is due every round, because it ran past
 * midnight. Any other is due every ten minutes. `tries` holds each night's last try.
 */
export function unfinishedNights(rows: readonly NightGame[], today: string, now: number, tries: ReadonlyMap<string, number>): string[] {
  const back = (days: number) => new Date(Date.parse(today) - days * DAY).toISOString().slice(0, 10);
  const open = rows.filter((row) => row.date < today && row.date >= back(UNFINISHED_DAYS) && (row.status === "live" || row.status === "scheduled"));
  const playing = new Set(open.filter((row) => row.status === "live" && row.date === back(1)).map((row) => row.date));
  return [...new Set(open.map((row) => row.date))].sort().filter((date) => playing.has(date) || now - (tries.get(date) ?? -Infinity) >= UNFINISHED_EVERY);
}

const RECENT_GAP_DAYS = 7;
const OLD_GAP_EVERY = 6 * 60 * MINUTE;

interface NightGap {
  /** Today in Eastern time. Tonight's games are still being filled, so they never count. */
  today: string;
  now: number;
  /** The last try at each night. */
  tries: ReadonlyMap<string, number>;
}

const clubKey = (date: string, team: string) => `${date}|${team}`;

/**
 * Nights whose turn it is, newest first. A night of the last week is due every
 * ten minutes. An older one is due every six hours, because what the provider
 * never recorded will not arrive.
 */
function dueNights(nights: Iterable<string>, { today, now, tries }: NightGap): string[] {
  const recent = new Date(Date.parse(today) - RECENT_GAP_DAYS * DAY).toISOString().slice(0, 10);
  return [...new Set(nights)]
    .filter((date) => date < today && now - (tries.get(date) ?? -Infinity) >= (date >= recent ? UNFINISHED_EVERY : OLD_GAP_EVERY))
    .sort((a, b) => b.localeCompare(a));
}

/** The nights of finished games that lack a row for either club. */
function unfilledNights(games: readonly NightGame[], have: ReadonlySet<string>): string[] {
  return games.filter((game) => game.status === "final" && !(have.has(clubKey(game.date, game.away)) && have.has(clubKey(game.date, game.home)))).map((game) => game.date);
}

/** Past nights with a finished game where either club has no player who played. */
export function missingBoxNights(games: readonly NightGame[], box: readonly { date: string; team: string; min: number | null }[], gap: NightGap): string[] {
  const have = new Set(box.filter((row) => (row.min ?? 0) > 0).map((row) => clubKey(row.date, row.team)));
  return dueNights(unfilledNights(games, have), gap);
}

/** Past nights with a finished game where either club has no tracking row. */
export function missingTrackingNights(games: readonly NightGame[], tracking: readonly { date: string; team: string }[], gap: NightGap): string[] {
  const have = new Set(tracking.map((row) => clubKey(row.date, row.team)));
  return dueNights(unfilledNights(games, have), gap);
}

/** Past nights where someone who played has no defensive rating. */
export function missingRatingNights(
  box: readonly { date: string; team: string; playerId: number; min: number | null }[],
  advanced: readonly { date: string; team: string; playerId: number; defRating?: number | null }[],
  gap: NightGap,
): string[] {
  const have = new Set(advanced.filter((row) => typeof row.defRating === "number").map((row) => `${clubKey(row.date, row.team)}|${row.playerId}`));
  return dueNights(box.filter((row) => (row.min ?? 0) > 0 && !have.has(`${clubKey(row.date, row.team)}|${row.playerId}`)).map((row) => row.date), gap);
}

/** Today first, then each unfinished past night, with no date twice. ESPN is asked for these scoreboards. */
export function espnScoreboardDates(today: string, unfinished: readonly string[]): string[] {
  return [today, ...unfinished.filter((date) => date !== today)];
}

const NBA_LIVE_SEASON = 2026;

/**
 * True when a 2026-27 game is still in progress today, or last night after midnight.
 * A leftover live row from an earlier night does not count.
 */
export function nbaLiveNow(rows: readonly (NightGame & { season?: number })[], today: string, lastNight: string): boolean {
  return rows.some((row) => (row.season ?? NBA_LIVE_SEASON) === NBA_LIVE_SEASON && row.status === "live" && (row.date === today || row.date === lastNight));
}

/** Both moneyline prices are present and not 0. */
export function bothMoneylines(line: { moneyline?: { away?: { price?: number | null }; home?: { price?: number | null } } } | undefined): boolean {
  const away = line?.moneyline?.away?.price;
  const home = line?.moneyline?.home?.price;
  return typeof away === "number" && Number.isFinite(away) && away !== 0 && typeof home === "number" && Number.isFinite(home) && home !== 0;
}

/** Horizon nights that still have an open game with no saved pair of moneylines. Odds API rows count first. */
export function unfilledOddsNights(
  rows: readonly NightGame[],
  odds: readonly { date: string; id: string; moneyline?: { away?: { price?: number | null }; home?: { price?: number | null } } }[],
  bdl: readonly { date: string; id: string; moneyline?: { away?: { price?: number | null }; home?: { price?: number | null } } }[],
  dates: readonly string[],
  now: number,
): string[] {
  const filled = new Set(
    [...bdl, ...odds].filter((line) => bothMoneylines(line)).map((line) => `${line.date}|${line.id}`),
  );
  return dates.filter((date) => [...openGameIds(rows, date, now)].some((id) => !filled.has(`${date}|${id}`)));
}

/**
 * The next later night to ask for odds. An unfilled night goes first.
 * When every later night is filled, the cursor still cycles so a later posted line can arrive.
 */
export function nextOddsNight(laterNights: readonly string[], unfilled: readonly string[], cursor: number): string | null {
  if (laterNights.length === 0) return null;
  const missing = laterNights.filter((date) => unfilled.includes(date));
  const pool = missing.length > 0 ? missing : laterNights;
  return pool[cursor % pool.length] ?? null;
}

const NIGHT_STATS_RETRY_MS = 30 * 60_000;
const TIP_SOON_MS = 2 * 60 * 60_000;

/**
 * Whether to read a finished night's pace, usage and shot zones now. It takes a
 * few minutes, so it waits while a tip is within two hours, and half an hour
 * after a try that came back short. Games later today do not hold it back.
 */
export function nightStatsDue(games: readonly { startsAt: string; status?: string }[], { now, triedAt }: { now: number; triedAt: number }): boolean {
  if (now - triedAt < NIGHT_STATS_RETRY_MS) return false;
  return !games.some((game) => {
    const wait = Date.parse(game.startsAt) - now;
    return game.status === "scheduled" && wait > 0 && wait < TIP_SOON_MS;
  });
}
