/**
 * What a stand-out points at on the page.
 *
 * A component marks the element that shows something with one of these keys
 * (`{...flashKey(standOutTargets.player(id))}`), and a stand-out lists the keys
 * it is about. Clicking the stand-out lights up the first one that is on
 * screen. Both sides build their keys here, so they cannot drift apart.
 */

const SPLIT = "split";

export const standOutTargets = {
  /** A player's row or tile. */
  player: (playerId: string) => `player:${playerId}`,
  /** One prop's row on the Players board. */
  boardProp: (playerId: string, stat: string) => `prop:${playerId}:${stat}`,
  /** A team's row or column: the fallback for a player the page does not list on their own. */
  team: (teamId: string) => `team:${teamId}`,
  /** A row of an injury report. */
  injury: (entryId: string) => `injury:${entryId}`,
  /** One offer on the game lines tab. */
  offer: (offerId: string) => `offer:${offerId}`,
  /** A row of the leaders board. */
  leader: (rowId: string) => `leader:${rowId}`,
  /** The hit rate at the head of the player page's stat strip. */
  hitRate: "hit-rate",
  /** The prop being researched, with its prices. */
  prop: "prop",
  /** The hit-rate chart. */
  chart: "chart",
  /** The summary of how similar players fared. */
  similar: "similar",
  /** The player page's header card. */
  hero: "hero",
  /** College Players' sample averages. */
  averages: "averages",
  /** College Players' game log. */
  log: "log",
  /** The missing-line sentence on one game's card. */
  line: (gameId: string) => `line:${gameId}`,
  /** The Matchup rest meters. */
  rest: "rest",
  /** The Top 25 card on Matchup or Team. */
  top25: "top25",
  /** One zone, shot type or play type row of the matchup breakdown. */
  split: (kind: SplitKind, id: string) => `${SPLIT}:${kind}:${id}`,
} as const;

export type SplitKind = "zone" | "shot" | "play";

/** The split a breakdown key points at, or null when the key is not a split row. */
export function splitTarget(target: string): { kind: SplitKind; id: string } | null {
  const [prefix, kind, id] = target.split(":");
  if (prefix !== SPLIT || !id) return null;
  return kind === "zone" || kind === "shot" || kind === "play" ? { kind, id } : null;
}

/** Spread onto the element that shows this key: `{...flashKey(standOutTargets.player(id))}`. */
export function flashKey(key: string) {
  return { "data-flash": key } as const;
}
