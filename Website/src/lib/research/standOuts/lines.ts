import type { Game, GameLines } from "@/data/types";
import { formatOdds } from "../odds";
import { lineRecordStandOuts } from "./gameLines";
import { hitRateTone, pickStandOuts, type StandOut } from "./standOut";
import { standOutTargets } from "./targets";

/**
 * Classic's Odds tab: lines backed by a strong or weak record, worded as
 * Studio's Matchup words them, then the offers carrying the best line whose
 * record says nothing either way. An offer is listed once: a record that
 * stands out speaks for it, best line or not.
 */
export function lineStandOuts(game: Game, lines: GameLines): StandOut[] {
  const offers = [...lines.spread, ...lines.total, ...lines.derivatives, ...lines.moneyline];
  const records = lineRecordStandOuts([{ game, offers }], { named: false, href: () => null });
  const bestLines = offers
    .filter((offer) => offer.isBest && !hitRateTone(offer.trend.wins, offer.trend.wins + offer.trend.losses))
    .map(
      (offer): StandOut => ({
        id: `${offer.id}:best`,
        tone: "good",
        subject: offer.title,
        figure: formatOdds(offer.price),
        text: "Best line for that market",
        href: null,
        targets: [standOutTargets.offer(offer.id)],
      }),
    );
  return pickStandOuts([records, bestLines]);
}
