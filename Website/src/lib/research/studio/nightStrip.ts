import type { MockupNightGame } from "./mockupNight";

/** How many games the Matchup strip keeps on the left. */
export const NIGHT_STRIP_PINS = 5;

/** The saved pin for one game on one night. NBA ids such as mia-bos repeat across nights. */
export function nightPinKey(league: string, date: string, gameId: string): string {
  return `${league}:${date}:${gameId}`;
}

function nightPinPrefix(league: string, date: string): string {
  return `${league}:${date}:`;
}

/** The game ids pinned on this league and night, in the order they were pinned. */
export function pinsForNight(pins: readonly string[], league: string, date: string): string[] {
  const prefix = nightPinPrefix(league, date);
  return pins.filter((key) => key.startsWith(prefix)).map((key) => key.slice(prefix.length));
}

/**
 * Pin or unpin one game. A sixth pin on the same night is left out until
 * one of the five is unpinned.
 */
export function toggleNightPin(pins: readonly string[], league: string, date: string, gameId: string): string[] {
  const key = nightPinKey(league, date, gameId);
  if (pins.includes(key)) return pins.filter((item) => item !== key);
  if (pinsForNight(pins, league, date).length >= NIGHT_STRIP_PINS) return [...pins];
  return [...pins, key];
}

export interface NightStripSplit {
  /** Up to five games: the pins, or the automatic fill when nothing is pinned. */
  left: MockupNightGame[];
  /** Every game that is not on the left, earliest tip first. */
  right: MockupNightGame[];
  /** True when the left side is the pinned list. */
  fromPins: boolean;
}

function take(game: MockupNightGame | undefined, picked: MockupNightGame[], seen: Set<string>): void {
  if (!game || seen.has(game.id) || picked.length >= NIGHT_STRIP_PINS) return;
  seen.add(game.id);
  picked.push(game);
}

/** Live games, then the opened game, then the rest of the night, up to five. */
function autoLeft(games: readonly MockupNightGame[], currentId: string | null): MockupNightGame[] {
  const picked: MockupNightGame[] = [];
  const seen = new Set<string>();
  for (const game of games) if (game.status === "live") take(game, picked, seen);
  take(currentId ? games.find((game) => game.id === currentId) : undefined, picked, seen);
  for (const game of games) take(game, picked, seen);
  return picked;
}

/**
 * Split the night for the Matchup strip. Pins that are not on this night
 * are ignored. Until any pin remains, the left five fill automatically.
 */
export function splitNightStrip(games: readonly MockupNightGame[], pinnedIds: readonly string[], currentId: string | null): NightStripSplit {
  const byId = new Map(games.map((game) => [game.id, game]));
  const pinned = pinnedIds.map((id) => byId.get(id)).filter((game): game is MockupNightGame => game != null).slice(0, NIGHT_STRIP_PINS);
  const fromPins = pinned.length > 0;
  const left = fromPins ? pinned : autoLeft(games, currentId);
  const leftIds = new Set(left.map((game) => game.id));
  return { left, right: games.filter((game) => !leftIds.has(game.id)), fromPins };
}

/** Phone row: pinned games first, then the rest. Tip order when nothing is pinned. */
export function phoneNightOrder(games: readonly MockupNightGame[], pinnedIds: readonly string[]): MockupNightGame[] {
  const split = splitNightStrip(games, pinnedIds, null);
  return split.fromPins ? [...split.left, ...split.right] : [...games];
}

/** The game `delta` steps away on the night, wrapping at either end. */
export function neighborNightGame(games: readonly MockupNightGame[], currentId: string, delta: -1 | 1): MockupNightGame | null {
  if (games.length === 0) return null;
  const index = games.findIndex((game) => game.id === currentId);
  if (index < 0) return games[0] ?? null;
  return games[(index + delta + games.length) % games.length] ?? null;
}
