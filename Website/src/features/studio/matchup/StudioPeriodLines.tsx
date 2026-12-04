"use client";

import { BookBadge } from "@/components/media/BookBadge";
import { useSportsbook } from "@/components/media/sportsbooks";
import { oddsPrice } from "@/components/research/PriceButton";
import type { Game, GameLineOffer } from "@/data/types";
import { offerLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { formatOdds } from "@/lib/research/odds";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { compactDerivativeTitle, trendHitLabel } from "@/lib/research/studio/altLineLabel";
import { OddsButton } from "../shared/OddsButton";
import { fieldLabel } from "../shared/styles";

/** The posted first-half spread and first-quarter total, each side saveable. */
export function StudioPeriodLines({ league, game, derivatives }: { league: string; game: Game; derivatives: readonly GameLineOffer[] }) {
  const half = ordered(derivatives, "h1_spread", ["away", "home"]);
  const quarter = ordered(derivatives, "q1_total", ["over", "under"]);
  if (half.length === 0 && quarter.length === 0) return <p className="mt-3 text-body text-fg-muted">No half or quarter lines posted yet.</p>;
  return (
    <div className="mt-3 space-y-3">
      <PeriodPair league={league} game={game} label="1st half spread" offers={half} />
      <PeriodPair league={league} game={game} label="1st quarter total" offers={quarter} />
    </div>
  );
}

function ordered(offers: readonly GameLineOffer[], market: GameLineOffer["market"], sides: readonly string[]): GameLineOffer[] {
  return sides.flatMap((side) => offers.filter((offer) => offer.market === market && offer.side === side && offer.price !== 0));
}

function PeriodPair({ league, game, label, offers }: { league: string; game: Game; label: string; offers: readonly GameLineOffer[] }) {
  if (offers.length === 0) return null;
  return (
    <div>
      <p className={fieldLabel}>{label}</p>
      <div className="mt-1.5 grid grid-cols-2 gap-2">
        {offers.map((offer) => (
          <PeriodButton key={offer.id} league={league} game={game} offer={offer} />
        ))}
      </div>
    </div>
  );
}

function PeriodButton({ league, game, offer }: { league: string; game: Game; offer: GameLineOffer }) {
  const { legs, toggle } = useSlip();
  const leg = offerLeg(league, game, offer);
  const saved = legs.some((item) => item.id === leg.id);
  const hit = trendHitLabel(offer.trend);
  const book = useSportsbook(offer.book);
  return (
    <OddsButton
      saved={saved}
      onToggle={() => toggle(leg)}
      best={offer.isBest}
      label={`${leg.title} at ${formatOdds(offer.price)}, ${book?.name ?? offer.book}`}
      className="justify-start text-left"
      {...flashKey(standOutTargets.offer(offer.id))}
    >
      <span className="min-w-0">
        <span className="block font-medium">{compactDerivativeTitle(offer)}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-caption">
          <span className={oddsPrice}>{formatOdds(offer.price)}</span>
          <BookBadge book={offer.book} />
          {hit ? <span className={oddsPrice}>{hit}</span> : null}
        </span>
      </span>
    </OddsButton>
  );
}
