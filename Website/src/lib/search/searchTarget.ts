import type { DatedGame } from "./destination";

/**
 * Who was listed on which Players night this season. Games are written once,
 * earliest first, and a player points at them by position.
 */
export interface SearchAppearances {
  games: [date: string, awayId: string, homeId: string, startsAt: string][];
  /** By player id: his average minutes (null before he has played) and the games he is listed in. */
  players: Record<string, [minutes: number | null, games: number[]]>;
}

export interface RosteredGame extends DatedGame {
  players: readonly string[];
}

export function packAppearances(games: readonly RosteredGame[], minutes: ReadonlyMap<string, number>): SearchAppearances {
  const listed = games.filter((game) => game.players.length > 0).sort(byTip);
  const players: SearchAppearances["players"] = {};
  listed.forEach((game, index) => {
    for (const id of game.players) {
      const average = minutes.get(id);
      const entry = (players[id] ??= [average === undefined ? null : Math.round(average * 10) / 10, []]);
      if (entry[1].at(-1) !== index) entry[1].push(index);
    }
  });
  return { games: listed.map((game) => [game.date, game.awayId, game.homeId, game.startsAt]), players };
}

export interface Appearances {
  /** Every game with a roster, earliest first. */
  games: DatedGame[];
  players: Map<string, { minutes: number | null; games: DatedGame[] }>;
}

export function unpackAppearances(packed: SearchAppearances | undefined): Appearances {
  if (!packed) return { games: [], players: new Map() };
  const games = packed.games.map(([date, awayId, homeId, startsAt]) => ({ id: `${awayId}-${homeId}`, date, awayId, homeId, startsAt }));
  const players: Appearances["players"] = new Map();
  for (const [id, [minutes, at]] of Object.entries(packed.players)) {
    players.set(id, { minutes, games: at.flatMap((index) => games[index] ?? []) });
  }
  return { games, players };
}

type When = Pick<DatedGame, "date" | "startsAt">;

function byTip(a: When, b: When): number {
  return a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt);
}

/**
 * The game a result opens on: the one on `day`, else the next one, else the
 * latest. With `exact`, only a game on `day` counts.
 */
export function searchTarget<T extends When>(games: readonly T[], day: string, exact = false): T | null {
  let next: T | null = null;
  let latest: T | null = null;
  for (const game of games) {
    if (exact && game.date !== day) continue;
    if (game.date >= day) {
      if (!next || byTip(game, next) < 0) next = game;
    } else if (!latest || byTip(game, latest) > 0) latest = game;
  }
  return next ?? latest;
}

/** The games a club plays, earliest first. */
export function gamesOfClub<T extends DatedGame>(games: readonly T[], teamId: string): T[] {
  return games.filter((game) => game.awayId === teamId || game.homeId === teamId).sort(byTip);
}
