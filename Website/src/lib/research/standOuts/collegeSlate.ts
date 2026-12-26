import type { Game } from "@/data/types";
import type { ResearchLinks } from "@/lib/routes";
import { missingLineFinding, rankedClubFinding } from "./college";
import { pickStandOuts, type StandOut } from "./standOut";

/**
 * College Games: ranked clubs and missing lines on the night's board. Rest
 * and Top 25 records are not on that board, so they stay out. Each finding
 * names its game and opens that matchup.
 */
export function collegeSlateStandOuts(games: readonly Game[], links: ResearchLinks): StandOut[] {
  const ranked = games
    .flatMap((game) => {
      const href = links.game(game.id, "odds", game.status);
      return [rankedClubFinding(game, game.away, href, true), rankedClubFinding(game, game.home, href, true)];
    })
    .filter((item): item is StandOut => item !== null)
    .sort((a, b) => rankOf(a) - rankOf(b) || a.id.localeCompare(b.id));
  const missing = games
    .flatMap((game) => {
      const item = missingLineFinding(game, links.game(game.id, "odds", game.status), true);
      return item ? [{ item, startsAt: game.startsAt }] : [];
    })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.item.id.localeCompare(b.item.id))
    .map(({ item }) => item);
  return pickStandOuts([ranked, missing]);
}

function rankOf(item: StandOut): number {
  const rank = Number(item.figure?.slice(1));
  return Number.isFinite(rank) ? rank : 99;
}
