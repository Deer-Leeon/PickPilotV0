import type { RotationPlayer } from "@/data/types";
import { propLeg } from "@/features/slip/legs";
import type { SlipLeg } from "@/features/slip/slipStore";
import { DEFAULT_SEASON, type SeasonYear } from "@/lib/season";

/** The Over on a player's featured prop, or null when no prop is posted. */
export function featuredOverLeg(league: string, entry: RotationPlayer, opponentAbbr: string, atHome: boolean, season: SeasonYear = DEFAULT_SEASON): SlipLeg | null {
  const prop = entry.featuredProp;
  if (!prop) return null;
  return propLeg({
    league,
    playerId: entry.player.id,
    playerName: entry.player.name,
    stat: prop.stat,
    line: prop.line,
    side: "over",
    price: prop.over.price,
    book: prop.over.book,
    matchup: atHome ? `vs ${opponentAbbr}` : `@ ${opponentAbbr}`,
    hits: entry.featuredHits?.hits ?? null,
    sample: entry.featuredHits?.total ?? null,
    season,
  });
}
