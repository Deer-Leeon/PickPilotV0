import type { Game } from "@/data/types";
import { formatTipTime } from "@/lib/format";

export interface SlateTipGroup {
  key: string;
  /** "7:30 PM ET · TNT" */
  label: string;
  games: Game[];
}

/**
 * The night's games under their tip time and network, earliest first, then
 * by network. Games in one group keep the order they came in.
 */
export function slateTipGroups(games: readonly Game[]): SlateTipGroup[] {
  const groups = new Map<string, SlateTipGroup & { startsAt: string; network: string }>();
  for (const game of games) {
    const key = `${game.startsAt}|${game.network}`;
    const group = groups.get(key);
    if (group) group.games.push(game);
    else groups.set(key, { key, label: `${formatTipTime(game.startsAt)} · ${game.network}`, games: [game], startsAt: game.startsAt, network: game.network });
  }
  return [...groups.values()]
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.network.localeCompare(b.network))
    .map(({ key, label, games: grouped }) => ({ key, label, games: grouped }));
}
