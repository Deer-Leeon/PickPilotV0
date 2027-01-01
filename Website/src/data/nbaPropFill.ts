import { isCoreStat } from "../lib/research/stats.ts";
import type { SavedGameId } from "./fixtures/nba/realGoat";
import type { SavedProp } from "./fixtures/nba/realGoatFeeds";

/** Past games of a season that have saved props, none of them for a stat added after the first eight. Newest first. */
export function gamesToBackfill(games: readonly SavedGameId[], props: readonly SavedProp[], season: number): SavedGameId[] {
  const held = new Set<number>();
  const done = new Set<number>();
  for (const prop of props) {
    if (prop.feed) continue;
    (isCoreStat(prop.stat) ? held : done).add(prop.vendorGameId);
  }
  return games
    .filter((game) => game.season === season && game.state === "final" && held.has(game.vendorId) && !done.has(game.vendorId))
    .sort((a, b) => b.date.localeCompare(a.date) || a.vendorId - b.vendorId);
}

/** The saved props with the added stats of these opening ones after them. Every saved line stays as it is. */
export function addBackfilledProps(saved: readonly SavedProp[], opening: readonly SavedProp[]): SavedProp[] {
  const key = (prop: SavedProp) => `${prop.vendorGameId}|${prop.playerId}|${prop.stat}`;
  const held = new Set(saved.map(key));
  return [...saved, ...opening.filter((prop) => !isCoreStat(prop.stat) && !held.has(key(prop)))];
}

/** The saved props with fresh ones merged in. A game whose rows were all replaced keeps the added stats it was backfilled with. */
export function mergeKeepingBackfill(saved: readonly SavedProp[], merged: readonly SavedProp[]): SavedProp[] {
  const added = new Set(merged.filter((prop) => !isCoreStat(prop.stat) && !prop.feed).map((prop) => prop.vendorGameId));
  return addBackfilledProps(merged, saved.filter((prop) => !prop.feed && !prop.live && !added.has(prop.vendorGameId)));
}
