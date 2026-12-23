/** When one game's prices were last confirmed, in seconds since 1970. A missing time is not known. */
export interface GameChecks {
  odds?: number;
  props?: number;
}

/**
 * When the provider last confirmed what the site shows. Only a complete check
 * that contained the price moves its time, so a line that was taken down, or a
 * check that failed, keeps the old one.
 */
export interface DataChecks {
  injuries?: number;
  /** By slate date, then by game, such as "cha-orl". */
  nights: Record<string, Record<string, GameChecks>>;
}

/** What an open page asks for every few seconds. */
export interface DataPulse {
  revision: number;
  checked: DataChecks | null;
  /** The server's clock, in milliseconds. */
  now: number;
}

export const NO_CHECKS: DataChecks = { nights: {} };

function time(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
}

/** Only the times that can be read. Null when this is not a list of checks. */
export function readChecks(value: unknown): DataChecks | null {
  if (typeof value !== "object" || value === null) return null;
  const { injuries, nights } = value as { injuries?: unknown; nights?: unknown };
  if (typeof nights !== "object" || nights === null) return null;
  const kept: DataChecks["nights"] = {};
  for (const [date, games] of Object.entries(nights)) {
    if (typeof games !== "object" || games === null) continue;
    kept[date] = Object.fromEntries(
      Object.entries(games as Record<string, { odds?: unknown; props?: unknown } | null>).map(([id, game]) => [id, { odds: time(game?.odds), props: time(game?.props) }]),
    );
  }
  return { injuries: time(injuries), nights: kept };
}

/** The same checks with these games' prices confirmed at `at`. */
export function confirmGames(checks: DataChecks, date: string, ids: Iterable<string>, kind: keyof GameChecks, at: number): DataChecks {
  const night = { ...checks.nights[date] };
  for (const id of ids) night[id] = { ...night[id], [kind]: at };
  return { ...checks, nights: { ...checks.nights, [date]: night } };
}

/** Only these nights, each present even when nothing on it was confirmed yet. */
export function keepNights(checks: DataChecks, dates: readonly string[]): DataChecks {
  return { ...checks, nights: Object.fromEntries(dates.map((date) => [date, checks.nights[date] ?? {}])) };
}

function later(left: number | undefined, right: number | undefined): number | undefined {
  return left === undefined || right === undefined ? (left ?? right) : Math.max(left, right);
}

/** The newer time of each. Servers can answer out of step, and a time never goes back. */
export function newestChecks(held: DataChecks | null, next: DataChecks | null): DataChecks | null {
  if (!held || !next) return held ?? next;
  const nights = Object.entries(next.nights).map(([date, games]) => {
    const old = held.nights[date] ?? {};
    const ids = new Set([...Object.keys(old), ...Object.keys(games)]);
    return [date, Object.fromEntries([...ids].map((id) => [id, { odds: later(old[id]?.odds, games[id]?.odds), props: later(old[id]?.props, games[id]?.props) }]))];
  });
  return { injuries: later(held.injuries, next.injuries), nights: { ...held.nights, ...Object.fromEntries(nights) } };
}

/** The oldest confirmed time among these games. Null when none was confirmed. */
export function oldestCheck(checks: DataChecks, date: string, ids: Iterable<string>, kind: keyof GameChecks): number | null {
  const times = [...ids].flatMap((id) => checks.nights[date]?.[id]?.[kind] ?? []);
  return times.length > 0 ? Math.min(...times) : null;
}
