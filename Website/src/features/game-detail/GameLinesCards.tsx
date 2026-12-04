import { BookBadge } from "@/components/media/BookBadge";
import { BestLineLegend } from "@/components/research/BestTag";
import { Card, CardHeader } from "@/components/ui/Card";
import { InsetRow } from "@/components/ui/InsetRow";
import type { Game, GameLineOffer, GameLines } from "@/data/types";
import { offerLeg } from "@/features/slip/legs";
import { SlipPriceButton } from "@/features/slip/SlipPriceButton";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { FAVORABLE_HIT_RATE } from "@/lib/research/hitRate";
import { formatOdds } from "@/lib/research/odds";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";

interface GameLinesCardsProps {
  league: string;
  game: Game;
  lines: GameLines;
}

const trendRate = (offer: GameLineOffer) => {
  const games = offer.trend.wins + offer.trend.losses;
  return games > 0 ? offer.trend.wins / games : null;
};

/** A trend this strong earns the "Strong trend" tag on the derivatives card. */
const STRONG_TREND = 0.7;

function OfferRow({ league, game, offer }: { league: string; game: Game; offer: GameLineOffer }) {
  const rate = trendRate(offer);
  const favorable = rate !== null && rate >= FAVORABLE_HIT_RATE;
  return (
    <InsetRow {...flashKey(standOutTargets.offer(offer.id))}>
      <div className="min-w-0">
        <div className="text-body font-bold text-fg">{offer.title}</div>
        <div className={cn("mt-0.5 font-mono text-caption", rate === null ? "text-fg-subtle" : favorable ? "text-good-fg" : "text-bad-fg")}>
          {offer.trend.wins}-{offer.trend.losses} {offer.trend.label}
          {rate !== null ? ` (${formatPercent(rate)} hit rate)` : ""}
        </div>
      </div>
      <SlipPriceButton leg={offerLeg(league, game, offer)} best={offer.isBest} className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg px-2.5 font-mono text-body font-bold">
        <span>{formatOdds(offer.price)}</span>
        <BookBadge book={offer.book} />
      </SlipPriceButton>
    </InsetRow>
  );
}

/** Spread, total, first-half and first-quarter lines and the moneyline, each with the trend behind it. */
export function GameLinesCards({ league, game, lines }: GameLinesCardsProps) {
  const strongTrend = lines.derivatives.some((offer) => (trendRate(offer) ?? 0) >= STRONG_TREND);
  const caption = (text: string, good = false) => (
    <span className={cn("font-mono text-caption", good ? "text-good-fg" : "text-fg-muted")}>{text}</span>
  );

  const cards: { title: string; action?: React.ReactNode; offers: GameLineOffer[] }[] = [
    { title: "Spread", offers: lines.spread },
    { title: "Total", action: caption(`${lines.consensusTotal} consensus`), offers: lines.total },
    { title: "Period lines", action: strongTrend ? caption("Strong trend", true) : caption("Derivatives"), offers: lines.derivatives },
    { title: "Moneyline", offers: lines.moneyline },
  ];

  return (
    <div className="space-y-3">
      <BestLineLegend />
      {/* Two cards side by side only where each leaves an offer title room beside its price and book tile. */}
      <div className="grid grid-cols-1 gap-4 @[44rem]:grid-cols-2">
        {cards.map((card) => (
          <Card key={card.title} className="space-y-3 p-4 sm:p-5">
            <CardHeader title={card.title} action={card.action} />
            <ul className="space-y-3">
              {card.offers.map((offer) => (
                <OfferRow key={offer.id} league={league} game={game} offer={offer} />
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </div>
  );
}
