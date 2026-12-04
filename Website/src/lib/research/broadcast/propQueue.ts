import { gradeRank, isTopGrade } from "@/lib/research/grades";
import type { BroadcastPropGame, BroadcastPropPlayer } from "./broadcastProps";

export const PROP_CATEGORIES = ["ALL", "PTS", "REB", "AST", "3PM", "RA"] as const;
export type PropCategory = (typeof PROP_CATEGORIES)[number];
export type PropSort = "slate" | "grade" | "hitRate";
export type RosterSide = "both" | "away" | "home";

export function isPropCategory(value: string | null): value is PropCategory {
  return PROP_CATEGORIES.includes(value as PropCategory);
}

/** The name contains the search, and the featured prop is the chosen stat. */
export function matchesQueue(player: BroadcastPropPlayer, query: string, stat: PropCategory): boolean {
  const needle = query.trim().toLowerCase();
  if (needle && !player.name.toLowerCase().includes(needle)) return false;
  return stat === "ALL" || player.prop?.stat === stat;
}

/** The game's players on one side, or both. */
export function sidePlayers(game: BroadcastPropGame | null, side: RosterSide): BroadcastPropPlayer[] {
  if (!game) return [];
  if (side === "both") return game.players;
  const abbr = side === "away" ? game.awayAbbr : game.homeAbbr;
  return game.players.filter((player) => player.teamAbbr === abbr);
}

/** A prop on the Edge Radar, with the game it belongs to. */
export interface EdgeProp {
  player: BroadcastPropPlayer;
  matchup: string;
}

function gradeOf(player: BroadcastPropPlayer): number {
  return player.prop ? gradeRank(player.prop.grade) : 99;
}

function rateOf(player: BroadcastPropPlayer): number {
  if (!player.hits || player.hits.total <= 0) return -1;
  return player.hits.hits / player.hits.total;
}

/** The games with the players that match the search and stat, in the chosen order. A game with no match is left out. */
export function queueGames(games: readonly BroadcastPropGame[], query: string, stat: PropCategory, sort: PropSort): BroadcastPropGame[] {
  return games.flatMap((game) => {
    const matched = game.players.filter((player) => matchesQueue(player, query, stat));
    const players = sort === "slate" ? matched : [...matched].sort((a, b) => (sort === "grade" ? gradeOf(a) - gradeOf(b) : rateOf(b) - rateOf(a)));
    return players.length > 0 ? [{ ...game, players }] : [];
  });
}

/** Props with a season record, from one game or "all". A prop without games is not plotted. */
export function edgeRows(games: readonly BroadcastPropGame[], gameId: string, stat: PropCategory, gradeAOnly: boolean): EdgeProp[] {
  return games.flatMap((game) => {
    if (gameId !== "all" && game.id !== gameId) return [];
    return game.players.flatMap((player) => {
      const prop = player.prop;
      const hits = player.hits;
      if (!prop || !hits || hits.total <= 0) return [];
      if (stat !== "ALL" && prop.stat !== stat) return [];
      if (gradeAOnly && !isTopGrade(prop.grade)) return [];
      return [{ player, matchup: game.label }];
    });
  });
}

/** The player across from `player` in their game: the one named as their opponent. */
export function opponentOf(player: BroadcastPropPlayer | null, games: readonly BroadcastPropGame[]): string | null {
  if (!player?.opponentName) return null;
  const game = games.find((item) => item.players.some((entry) => entry.id === player.id));
  return game?.players.find((entry) => entry.name === player.opponentName)?.id ?? null;
}

/** The `compare` URL value for `nextId`. The default opponent needs none. */
export function compareParam(nextId: string, playerA: BroadcastPropPlayer | null, games: readonly BroadcastPropGame[]): string | null {
  return nextId === opponentOf(playerA, games) ? null : nextId;
}

/** The Shot zones tab's second player: the `compare` value, else the opponent. "none" clears it. */
export function comparedPlayer(compare: string | null, playerA: BroadcastPropPlayer | null, games: readonly BroadcastPropGame[]): BroadcastPropPlayer | null {
  const players = games.flatMap((game) => game.players);
  if (!playerA || compare === "none") return null;
  if (compare) return players.find((player) => player.id === compare && player.id !== playerA.id) ?? null;
  const id = opponentOf(playerA, games);
  return id ? players.find((player) => player.id === id) ?? null : null;
}
