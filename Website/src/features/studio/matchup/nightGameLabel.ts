import { formatTipTime } from "@/lib/format";
import type { MockupNightGame } from "@/lib/research/studio/mockupNight";

/** The short line under a night chip: Live and the score, Final and the score, or the tip. */
export function nightGameDetail(game: MockupNightGame): string {
  if (game.status === "final") {
    return game.away.score !== null && game.home.score !== null ? `Final ${game.away.score}–${game.home.score}` : "Final";
  }
  if (game.status === "postponed") return "Postponed";
  if (game.status === "live") {
    return game.away.score !== null && game.home.score !== null ? `Live ${game.away.score}–${game.home.score}` : "Live";
  }
  return formatTipTime(game.startsAt);
}

/**
 * The line drawn under a strip chip. Five of these have to fit beside the
 * opened game at 1280px with Stand Outs open, so a final keeps the score
 * and a tip drops the zone.
 */
export function nightGameChipDetail(game: MockupNightGame): string {
  if (game.status === "final") {
    return game.away.score !== null && game.home.score !== null ? `${game.away.score}–${game.home.score}` : "Final";
  }
  if (game.status === "postponed") return "Postponed";
  if (game.status === "live") {
    return game.away.score !== null && game.home.score !== null ? `${game.away.score}–${game.home.score}` : "Live";
  }
  return formatTipTime(game.startsAt).replace(/ ET$/, "");
}

/** The accessible name for opening one night game. */
export function nightGameOpenLabel(game: MockupNightGame): string {
  const detail = nightGameDetail(game);
  return `Open ${game.away.rank != null ? `${game.away.rank} ` : ""}${game.away.team.fullName} ${game.neutral === true ? "vs" : "at"} ${game.home.rank != null ? `${game.home.rank} ` : ""}${game.home.team.fullName}${game.neutral === true ? ", Neutral" : ""}, ${detail}`;
}
