import type { Game } from "@/data/types";
import { formatTipTime } from "@/lib/format";
import { nationalTvCount } from "./slateFilter";

/**
 * The night in one line: "6 games · first tip 7:30 PM ET · 2 on national TV".
 * The TV part is left out when no game is on national TV.
 */
export function nightSummary(games: readonly Game[]): string {
  if (games.length === 0) return "No games";
  const first = games.reduce((earliest, game) => (game.startsAt < earliest.startsAt ? game : earliest));
  const national = nationalTvCount(games);
  const parts = [`${games.length} ${games.length === 1 ? "game" : "games"}`, `first tip ${formatTipTime(first.startsAt)}`];
  if (national > 0) parts.push(`${national} on national TV`);
  return parts.join(" · ");
}
