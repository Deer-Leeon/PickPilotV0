import { formatTipTime } from "@/lib/format";
import type { MockupNightGame } from "./mockupNight";

/** "101–99", away first. Null unless both scores are known. */
export function nightGameScore(game: MockupNightGame): string | null {
  return game.away.score !== null && game.home.score !== null ? `${game.away.score}–${game.home.score}` : null;
}

/** The short line under a night chip: Live and the score, Final and the score, or the tip. */
export function nightGameDetail(game: MockupNightGame): string {
  if (game.status === "postponed") return "Postponed";
  if (game.status === "final" || game.status === "live") {
    const word = game.status === "final" ? "Final" : "Live";
    const score = nightGameScore(game);
    return score ? `${word} ${score}` : word;
  }
  return formatTipTime(game.startsAt);
}

/**
 * The line drawn under a strip chip. Five of these have to fit beside the
 * opened game at 1280px with Stand Outs open, so a final keeps the score
 * and a tip drops the zone.
 */
export function nightGameChipDetail(game: MockupNightGame): string {
  if (game.status === "final") return nightGameScore(game) ?? "Final";
  if (game.status === "postponed") return "Postponed";
  if (game.status === "live") return nightGameScore(game) ?? "Live";
  return formatTipTime(game.startsAt).replace(/ ET$/, "");
}

/** Both clubs in full, "New York Knicks at Boston Celtics". */
export function nightGameName(game: MockupNightGame): string {
  const side = (entry: MockupNightGame["away"]) => `${entry.rank != null ? `${entry.rank} ` : ""}${entry.team.fullName}`;
  return `${side(game.away)} ${game.neutral === true ? "vs" : "at"} ${side(game.home)}${game.neutral === true ? ", Neutral" : ""}`;
}

/** The accessible name for opening one night game. */
export function nightGameOpenLabel(game: MockupNightGame): string {
  return `Open ${nightGameName(game)}, ${nightGameDetail(game)}`;
}
