import type { SavedGameId } from "./fixtures/nba/realGoat";

const MINUTE = 60_000;
/** Tonight's prices go round as fast as the allowance lets them, but never twice within a minute. */
const TONIGHT_EVERY = MINUTE;
/** Tonight's game with no props posted yet. */
const TONIGHT_EMPTY_EVERY = 20 * MINUTE;
/** The next night with games, where props are posted next. */
const NEXT_NIGHT_EVERY = 30 * MINUTE;
/** A started game whose opening line did not arrive is asked again after this. */
const OPENING_EVERY = 20 * MINUTE;
const LATER_EVERY = 60 * MINUTE;
const LATER_EMPTY_EVERY = 6 * 60 * MINUTE;
/** One check in this many goes to a started game's opening line or a later night, while tonight is still waiting. */
const OTHER_SHARE = 6;

export interface PropCheck {
  at: number;
  /** The last check found no props posted. */
  empty: boolean;
}

export interface PropRota {
  /** Eastern day, "2026-12-23". */
  today: string;
  now: number;
  /** When each game was last checked, by vendor id. */
  checks: ReadonlyMap<number, PropCheck>;
  /** Games whose opening line is already saved. */
  opened: ReadonlySet<number>;
  /** How many checks were made before this one. */
  turn: number;
}

function started(game: SavedGameId): boolean {
  return game.state === "in_progress" || game.state === "final";
}

/**
 * The game whose props to check next, or null when none is due. Tonight's games
 * that have not started come first, longest unchecked first. A started game is
 * asked once for its opening line and then leaves.
 */
export function nextPropGame(games: readonly SavedGameId[], { today, now, checks, opened, turn }: PropRota): SavedGameId | null {
  const nextNight = games.reduce<string | null>((first, game) => (game.date > today && (first === null || game.date < first) ? game.date : first), null);
  const checkedAt = (game: SavedGameId) => checks.get(game.vendorId)?.at ?? -Infinity;
  const every = (game: SavedGameId) => {
    const empty = checks.get(game.vendorId)?.empty ?? false;
    if (game.date === today) return empty ? TONIGHT_EMPTY_EVERY : TONIGHT_EVERY;
    if (game.date === nextNight) return NEXT_NIGHT_EVERY;
    return empty ? LATER_EMPTY_EVERY : LATER_EVERY;
  };
  const longest = (some: readonly SavedGameId[]) =>
    [...some].sort((a, b) => (checkedAt(a) === checkedAt(b) ? a.date.localeCompare(b.date) || a.vendorId - b.vendorId : checkedAt(a) - checkedAt(b)))[0] ?? null;

  const scheduled = games.filter((game) => game.state === "scheduled" && now - checkedAt(game) >= every(game));
  const tonight = longest(scheduled.filter((game) => game.date === today));
  const opening = games.find((game) => started(game) && !opened.has(game.vendorId) && now - checkedAt(game) >= OPENING_EVERY) ?? null;
  const other = opening ?? longest(scheduled.filter((game) => game.date !== today));
  return turn % OTHER_SHARE === OTHER_SHARE - 1 ? (other ?? tonight) : (tonight ?? other);
}

/** How many props checks a round makes: two on the trial's 5 requests a minute, more on a larger allowance, and one while live games fill the round. */
export function propChecks(limit: number, before: number): number {
  return Math.max(1, Math.min(Math.max(2, Math.floor(limit / 60)), limit - before - 1));
}

/** How long ago the most out-of-date of tonight's games was checked. Null until each has been, and once all have started. */
export function oldestTonight(games: readonly SavedGameId[], { today, now, checks }: Pick<PropRota, "today" | "now" | "checks">): number | null {
  const ages = games.filter((game) => game.date === today && game.state === "scheduled").map((game) => now - (checks.get(game.vendorId)?.at ?? -Infinity));
  const oldest = Math.max(...ages);
  return Number.isFinite(oldest) ? oldest : null;
}
