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

/** The due checks this round has room for, always at least one, and the requests left for everything else. */
export function fitChecks(due: readonly Check[], room: number): { take: Check[]; left: number } {
  const take = due.slice(0, Math.max(1, Math.floor(room / CHECK_COST)));
  return { take, left: take.length > 0 ? Math.max(0, room - take.length * CHECK_COST) : Math.max(1, room) };
}

interface NightGame {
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
